
from flask import Blueprint, request, jsonify, session
from decimal import Decimal
from uuid import uuid4
from db import get_db_connection

# Create the order API blueprint.
orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


# Custom error class for checkout validation.
class CheckoutError(Exception):
    def __init__(self, message, status_code=400):
        self.message = message
        self.status_code = status_code


def get_buyer_id(cursor):
    # Identify the buyer using the logged-in session.
    user_id = session.get("user_id")

    if not user_id:
        raise CheckoutError("Please log in first", 401)

    # Verify that the account is an active buyer.
    cursor.execute(
        """
        SELECT id, role, status
        FROM users
        WHERE id = %s
        """,
        (user_id,)
    )

    user = cursor.fetchone()

    if not user or user["status"] != "active":
        raise CheckoutError("Your account is unavailable", 401)

    if user["role"] != "buyer":
        raise CheckoutError("Only buyers can place orders", 403)

    return user_id


# Create a new order.
@orders_bp.route("", methods=["POST"])
def create_order():
    data = request.get_json(silent=True) or {}

    items = data.get("items")
    shipping_address = data.get("shipping_address", "").strip()
    payment_method = data.get("payment_method")

    # Validate the checkout information.
    if not isinstance(items, list) or not items:
        return jsonify({"message": "Your cart is empty"}), 400

    if not isinstance(shipping_address, str) or not shipping_address.strip():
        return jsonify({"message": "Shipping address is required"}), 400

    allowed_methods = [
        "simulated_card",
        "simulated_upi",
        "cash_on_delivery"
    ]

    if payment_method not in allowed_methods:
        return jsonify({"message": "Invalid payment method"}), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Start a transaction so stock and order changes are atomic.
        connection.start_transaction()

        user_id = get_buyer_id(cursor)

        subtotal = Decimal("0.00")
        order_items = []
        processed_items = set()

        # Validate every product and lock its stock row.
        for item in items:
            product_id = item.get("product_id")
            variant_id = item.get("variant_id")
            quantity = item.get("quantity")

            if (
                not isinstance(product_id, int)
                or isinstance(product_id, bool)
                or product_id < 1
            ):
                raise CheckoutError("Invalid product ID")

            if (
                not isinstance(quantity, int)
                or isinstance(quantity, bool)
                or quantity < 1
            ):
                raise CheckoutError("Invalid product quantity")

            if variant_id is not None and (
                not isinstance(variant_id, int)
                or isinstance(variant_id, bool)
                or variant_id < 1
            ):
                raise CheckoutError("Invalid variant ID")

            # Prevent duplicate product/variant entries.
            item_key = (product_id, variant_id)

            if item_key in processed_items:
                raise CheckoutError("Duplicate cart items are not allowed")

            processed_items.add(item_key)

            # Lock the product row and verify that it is approved.
            cursor.execute(
                """
                SELECT id, seller_id, name, price,
                       stock_quantity, has_variants, status
                FROM products
                WHERE id = %s
                FOR UPDATE
                """,
                (product_id,)
            )

            product = cursor.fetchone()

            if not product or product["status"] != "approved":
                raise CheckoutError(
                    "A product in your cart is unavailable"
                )

            # Read stock and price from the selected variant if applicable.
            if variant_id is not None:
                if not product["has_variants"]:
                    raise CheckoutError(
                        "This product does not have variants"
                    )

                cursor.execute(
                    """
                    SELECT id, price, stock_quantity
                    FROM product_variants
                    WHERE id = %s AND product_id = %s
                    FOR UPDATE
                    """,
                    (variant_id, product_id)
                )

                variant = cursor.fetchone()

                if not variant:
                    raise CheckoutError("Selected variant not found")

                available_stock = variant["stock_quantity"]
                unit_price = Decimal(str(variant["price"]))

            else:
                if product["has_variants"]:
                    raise CheckoutError(
                        "Please select a product variant"
                    )

                available_stock = product["stock_quantity"]
                unit_price = Decimal(str(product["price"]))

            # Check stock before making any changes.
            if available_stock < quantity:
                raise CheckoutError(
                    f"Insufficient stock for {product['name']}"
                )

            # Calculate the item total using the database price.
            item_total = unit_price * quantity
            subtotal += item_total

            order_items.append({
                "product_id": product_id,
                "variant_id": variant_id,
                "seller_id": product["seller_id"],
                "product_name": product["name"],
                "quantity": quantity,
                "unit_price": unit_price,
                "total_price": item_total,
                "quantity_before": available_stock,
                "quantity_after": available_stock - quantity
            })

        # Shipping is free in this marketplace version.
        shipping_fee = Decimal("0.00")
        total_amount = subtotal + shipping_fee

        # Generate a unique order number.
        order_number = f"MS-{uuid4().hex[:12].upper()}"

        # Create the main order record.
        cursor.execute(
            """
            INSERT INTO orders (
                order_number,
                user_id,
                subtotal,
                shipping_fee,
                total_amount,
                shipping_address,
                status
            )
            VALUES (%s, %s, %s, %s, %s, %s, 'pending')
            """,
            (
                order_number,
                user_id,
                subtotal,
                shipping_fee,
                total_amount,
                shipping_address
            )
        )

        order_id = cursor.lastrowid

        # Simulate successful card/UPI payments.
        # Cash on delivery remains pending.
        payment_status = (
            "pending"
            if payment_method == "cash_on_delivery"
            else "successful"
        )

        transaction_reference = (
            f"SIM-{uuid4().hex[:16].upper()}"
            if payment_status == "successful"
            else None
        )

        # Save the payment record.
        cursor.execute(
            """
            INSERT INTO payments (
                order_id,
                payment_method,
                payment_status,
                transaction_reference,
                amount,
                paid_at
            )
            VALUES (
                %s, %s, %s, %s, %s,
                CASE
                    WHEN %s = 'successful' THEN CURRENT_TIMESTAMP
                    ELSE NULL
                END
            )
            """,
            (
                order_id,
                payment_method,
                payment_status,
                transaction_reference,
                total_amount,
                payment_status
            )
        )

        # Save order items and update stock.
        for item in order_items:
            cursor.execute(
                """
                INSERT INTO order_items (
                    order_id,
                    product_id,
                    seller_id,
                    variant_id,
                    product_name,
                    quantity,
                    unit_price,
                    total_price
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    order_id,
                    item["product_id"],
                    item["seller_id"],
                    item["variant_id"],
                    item["product_name"],
                    item["quantity"],
                    item["unit_price"],
                    item["total_price"]
                )
            )

            # Deduct stock from the correct inventory row.
            if item["variant_id"] is not None:
                cursor.execute(
                    """
                    UPDATE product_variants
                    SET stock_quantity = %s
                    WHERE id = %s AND product_id = %s
                    """,
                    (
                        item["quantity_after"],
                        item["variant_id"],
                        item["product_id"]
                    )
                )
            else:
                cursor.execute(
                    """
                    UPDATE products
                    SET stock_quantity = %s
                    WHERE id = %s
                    """,
                    (
                        item["quantity_after"],
                        item["product_id"]
                    )
                )

            # Record the stock change.
            cursor.execute(
                """
                INSERT INTO inventory_history (
                    product_id,
                    variant_id,
                    seller_id,
                    change_type,
                    quantity_before,
                    quantity_changed,
                    quantity_after,
                    reason,
                    order_id
                )
                VALUES (%s, %s, %s, 'purchase', %s, %s, %s, %s, %s)
                """,
                (
                    item["product_id"],
                    item["variant_id"],
                    item["seller_id"],
                    item["quantity_before"],
                    -item["quantity"],
                    item["quantity_after"],
                    f"Purchase for order {order_number}",
                    order_id
                )
            )

        # Commit order, payment and stock changes together.
        connection.commit()

        return jsonify({
            "message": "Order placed successfully",
            "order": {
                "id": order_id,
                "order_number": order_number,
                "subtotal": float(subtotal),
                "shipping_fee": float(shipping_fee),
                "total_amount": float(total_amount),
                "status": "pending",
                "payment_status": payment_status
            }
        }), 201

    except CheckoutError as error:
        if connection:
            connection.rollback()

        return jsonify({"message": error.message}), error.status_code

    except Exception as error:
        if connection:
            connection.rollback()

        print("Order creation error:", error)

        return jsonify({
            "message": "Unable to place order. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# Get the logged-in buyer's order history.
@orders_bp.route("", methods=["GET"])
def get_orders():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Verify buyer authentication.
        user_id = get_buyer_id(cursor)

        # Fetch only orders belonging to this buyer.
        cursor.execute(
            """
            SELECT
                o.id,
                o.order_number,
                o.subtotal,
                o.shipping_fee,
                o.total_amount,
                o.shipping_address,
                o.status,
                o.created_at,
                p.payment_method,
                p.payment_status
            FROM orders o
            LEFT JOIN payments p ON p.order_id = o.id
            WHERE o.user_id = %s
            ORDER BY o.created_at DESC
            """,
            (user_id,)
        )

        orders = cursor.fetchall()

        # Return an empty list when the buyer has no orders.
        if not orders:
            return jsonify({"orders": []})

        # Collect order IDs for fetching their purchased products.
        order_ids = [order["id"] for order in orders]
        placeholders = ", ".join(["%s"] * len(order_ids))

        # Fetch purchased items along with their product images.
        cursor.execute(
            f"""
            SELECT
                oi.order_id,
                oi.product_id,
                oi.variant_id,
                oi.product_name,
                oi.quantity,
                oi.unit_price,
                oi.total_price,
                (
                    SELECT pi.image_url
                    FROM product_images pi
                    WHERE pi.product_id = oi.product_id
                    ORDER BY pi.id ASC
                    LIMIT 1
                ) AS image
            FROM order_items oi
            WHERE oi.order_id IN ({placeholders})
            """,
            tuple(order_ids)
        )

        items = cursor.fetchall()

        # Group purchased items under their corresponding orders.
        items_by_order = {}

        for item in items:
            order_id = item["order_id"]
            items_by_order.setdefault(order_id, []).append(item)

        # Attach products and convert database values for JSON.
        for order in orders:
            order["items"] = items_by_order.get(order["id"], [])

            for field in ["subtotal", "shipping_fee", "total_amount"]:
                order[field] = float(order[field])

            # Convert product prices to numbers.
            for item in order["items"]:
                item["unit_price"] = float(item["unit_price"])
                item["total_price"] = float(item["total_price"])

        return jsonify({"orders": orders})

    except CheckoutError as error:
        return jsonify({"message": error.message}), error.status_code

    except Exception as error:
        print("Order history error:", error)

        return jsonify({
            "message": "Unable to retrieve orders"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# Get the logged-in seller's ID and verify their account.
def get_seller_id(cursor):
    user_id = session.get("user_id")

    if not user_id:
        raise CheckoutError("Please log in first", 401)

    # Verify that the logged-in user is an active seller.
    cursor.execute(
        """
        SELECT id, role, status
        FROM users
        WHERE id = %s
        """,
        (user_id,)
    )

    user = cursor.fetchone()

    if not user or user["status"] != "active":
        raise CheckoutError("Your account is unavailable", 401)

    if user["role"] != "seller":
        raise CheckoutError("Only sellers can view seller orders", 403)

    # Get the seller profile ID used by order_items.
    cursor.execute(
        """
        SELECT id
        FROM seller_profiles
        WHERE user_id = %s
        """,
        (user_id,)
    )

    seller = cursor.fetchone()

    if not seller:
        raise CheckoutError("Seller profile not found", 404)

    return seller["id"]


# Get orders containing products belonging to the logged-in seller.
@orders_bp.route("/seller", methods=["GET"])
def get_seller_orders():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Verify seller authentication and identify the seller.
        seller_id = get_seller_id(cursor)

        # Fetch only this seller's products from customer orders.
        cursor.execute(
            """
            SELECT
                o.id AS order_id,
                o.order_number,
                o.shipping_address,
                o.status AS order_status,
                o.created_at,
                u.full_name AS buyer_name,
                u.email AS buyer_email,
                p.payment_method,
                p.payment_status,
                oi.product_id,
                oi.variant_id,
                oi.product_name,
                oi.quantity,
                oi.unit_price,
                oi.total_price,
                (
                    SELECT pi.image_url
                    FROM product_images pi
                    WHERE pi.product_id = oi.product_id
                    ORDER BY pi.id ASC
                    LIMIT 1
                ) AS image
            FROM order_items oi
            INNER JOIN orders o
                ON o.id = oi.order_id
            INNER JOIN users u
                ON u.id = o.user_id
            LEFT JOIN payments p
                ON p.order_id = o.id
            WHERE oi.seller_id = %s
            ORDER BY o.created_at DESC
            """,
            (seller_id,)
        )

        rows = cursor.fetchall()

        # Group the seller's products under their respective orders.
        orders_by_id = {}

        for row in rows:
            order_id = row["order_id"]

            if order_id not in orders_by_id:
                orders_by_id[order_id] = {
                    "id": order_id,
                    "order_number": row["order_number"],
                    "buyer_name": row["buyer_name"],
                    "buyer_email": row["buyer_email"],
                    "shipping_address": row["shipping_address"],
                    "status": row["order_status"],
                    "payment_method": row["payment_method"],
                    "payment_status": row["payment_status"],
                    "created_at": row["created_at"],
                    "seller_subtotal": 0.0,
                    "items": []
                }

            # Convert database decimal values into JSON numbers.
            unit_price = float(row["unit_price"])
            total_price = float(row["total_price"])

            orders_by_id[order_id]["seller_subtotal"] += total_price

            orders_by_id[order_id]["items"].append({
                "product_id": row["product_id"],
                "variant_id": row["variant_id"],
                "product_name": row["product_name"],
                "quantity": row["quantity"],
                "unit_price": unit_price,
                "total_price": total_price,
                "image": row["image"]
            })

        return jsonify({
            "message": "Seller orders loaded successfully",
            "orders": list(orders_by_id.values())
        }), 200

    except CheckoutError as error:
        return jsonify({"message": error.message}), error.status_code

    except Exception as error:
        print("Seller orders error:", error)

        return jsonify({
            "message": "Unable to retrieve seller orders"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# SECTION 12: Verify Admin access.
# ============================================================

def get_admin_id(cursor):
    # Get the logged-in user's ID from the session.
    user_id = session.get("user_id")

    if not user_id:
        raise CheckoutError("Please log in first", 401)

    # Verify that the account is active and has the admin role.
    cursor.execute(
        """
        SELECT id, role, status
        FROM users
        WHERE id = %s
        """,
        (user_id,)
    )

    user = cursor.fetchone()

    if not user or user["status"] != "active":
        raise CheckoutError("Your account is unavailable", 401)

    if user["role"] != "admin":
        raise CheckoutError("Only admins can manage all orders", 403)

    return user_id


# ============================================================
# SECTION 13: Admin views all marketplace orders.
# ============================================================

@orders_bp.route("/admin", methods=["GET"])
def get_all_admin_orders():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Verify Admin access.
        get_admin_id(cursor)

        # Fetch all marketplace orders with buyer and payment details.
        cursor.execute(
            """
            SELECT
                o.id,
                o.order_number,
                o.user_id,
                u.full_name AS buyer_name,
                u.email AS buyer_email,
                o.subtotal,
                o.shipping_fee,
                o.total_amount,
                o.shipping_address,
                o.status,
                o.created_at,
                o.updated_at,
                p.payment_method,
                p.payment_status
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id
            LEFT JOIN payments p ON p.order_id = o.id
            ORDER BY o.created_at DESC
            """
        )

        orders = cursor.fetchall()

        if not orders:
            return jsonify({
                "message": "No orders found",
                "total": 0,
                "orders": []
            }), 200

        # Fetch the purchased products for all orders.
        order_ids = [order["id"] for order in orders]
        placeholders = ", ".join(["%s"] * len(order_ids))

        cursor.execute(
            f"""
            SELECT
                oi.order_id,
                oi.product_id,
                oi.seller_id,
                oi.variant_id,
                oi.product_name,
                oi.quantity,
                oi.unit_price,
                oi.total_price
            FROM order_items oi
            WHERE oi.order_id IN ({placeholders})
            ORDER BY oi.id ASC
            """,
            tuple(order_ids)
        )

        items = cursor.fetchall()

        # Group purchased products by order ID.
        items_by_order = {}

        for item in items:
            order_id = item["order_id"]

            items_by_order.setdefault(order_id, []).append({
                "product_id": item["product_id"],
                "seller_id": item["seller_id"],
                "variant_id": item["variant_id"],
                "product_name": item["product_name"],
                "quantity": item["quantity"],
                "unit_price": float(item["unit_price"]),
                "total_price": float(item["total_price"])
            })

        # Convert database Decimal values into JSON numbers.
        for order in orders:
            order["subtotal"] = float(order["subtotal"])
            order["shipping_fee"] = float(order["shipping_fee"])
            order["total_amount"] = float(order["total_amount"])
            order["items"] = items_by_order.get(order["id"], [])

        return jsonify({
            "message": "Admin orders loaded successfully",
            "total": len(orders),
            "orders": orders
        }), 200

    except CheckoutError as error:
        return jsonify({
            "message": error.message
        }), error.status_code

    except Exception as error:
        print("Admin orders error:", error)

        return jsonify({
            "message": "Unable to retrieve marketplace orders"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ============================================================
# SECTION 14: Admin updates an order's status.
# ============================================================

@orders_bp.route("/admin/<int:order_id>/status", methods=["PATCH"])
def update_admin_order_status(order_id):

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    # Only database-supported order statuses are accepted.
    allowed_statuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ]

    if new_status not in allowed_statuses:
        return jsonify({
            "message": "Invalid order status"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Start a transaction to protect order and inventory updates.
        connection.start_transaction()

        # Verify Admin access.
        get_admin_id(cursor)

        # Lock the order so concurrent status changes cannot conflict.
        cursor.execute(
            """
            SELECT id, status, order_number
            FROM orders
            WHERE id = %s
            FOR UPDATE
            """,
            (order_id,)
        )

        order = cursor.fetchone()

        if not order:
            raise CheckoutError("Order not found", 404)

        current_status = order["status"]

        # Do not process an order that has already been cancelled.
        if current_status == "cancelled":
            raise CheckoutError(
                "A cancelled order cannot be updated again",
                400
            )

        # Do not cancel an order that has already shipped or been delivered.
        if new_status == "cancelled" and current_status in [
            "shipped",
            "delivered"
        ]:
            raise CheckoutError(
                "Shipped or delivered orders cannot be cancelled",
                400
            )

        if current_status == new_status:
            raise CheckoutError(
                f"Order is already {new_status}",
                400
            )

        # When cancelling an order, restore its inventory.
        if new_status == "cancelled":

            cursor.execute(
                """
                SELECT
                    product_id,
                    seller_id,
                    variant_id,
                    quantity
                FROM order_items
                WHERE order_id = %s
                """,
                (order_id,)
            )

            order_items = cursor.fetchall()

            for item in order_items:

                # Restore variant stock when the item has a variant.
                if item["variant_id"] is not None:

                    cursor.execute(
                        """
                        SELECT stock_quantity
                        FROM product_variants
                        WHERE id = %s
                        FOR UPDATE
                        """,
                        (item["variant_id"],)
                    )

                    variant = cursor.fetchone()

                    if not variant:
                        raise CheckoutError(
                            "Unable to restore product variant stock",
                            500
                        )

                    old_stock = variant["stock_quantity"]
                    new_stock = old_stock + item["quantity"]

                    cursor.execute(
                        """
                        UPDATE product_variants
                        SET stock_quantity = %s
                        WHERE id = %s
                        """,
                        (new_stock, item["variant_id"])
                    )

                # Otherwise restore the normal product stock.
                else:

                    cursor.execute(
                        """
                        SELECT stock_quantity
                        FROM products
                        WHERE id = %s
                        FOR UPDATE
                        """,
                        (item["product_id"],)
                    )

                    product = cursor.fetchone()

                    if not product:
                        raise CheckoutError(
                            "Unable to restore product stock",
                            500
                        )

                    old_stock = product["stock_quantity"]
                    new_stock = old_stock + item["quantity"]

                    cursor.execute(
                        """
                        UPDATE products
                        SET stock_quantity = %s
                        WHERE id = %s
                        """,
                        (new_stock, item["product_id"])
                    )

                # Record the inventory restoration.
                cursor.execute(
                    """
                    INSERT INTO inventory_history (
                        product_id,
                        variant_id,
                        seller_id,
                        change_type,
                        quantity_before,
                        quantity_changed,
                        quantity_after,
                        reason,
                        order_id
                    )
                    VALUES (
                        %s, %s, %s, 'cancellation',
                        %s, %s, %s, %s, %s
                    )
                    """,
                    (
                        item["product_id"],
                        item["variant_id"],
                        item["seller_id"],
                        old_stock,
                        item["quantity"],
                        new_stock,
                        f"Cancellation of order {order['order_number']}",
                        order_id
                    )
                )

        # Update the order status.
        cursor.execute(
            """
            UPDATE orders
            SET status = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
            """,
            (new_status, order_id)
        )

        # Commit the status and inventory changes together.
        connection.commit()

        return jsonify({
            "message": "Order status updated successfully",
            "order_id": order_id,
            "order_number": order["order_number"],
            "previous_status": current_status,
            "status": new_status
        }), 200

    except CheckoutError as error:
        if connection:
            connection.rollback()

        return jsonify({
            "message": error.message
        }), error.status_code

    except Exception as error:
        if connection:
            connection.rollback()

        print("Admin order status update error:", error)

        return jsonify({
            "message": "Unable to update order status"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()

