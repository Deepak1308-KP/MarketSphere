
from flask import Blueprint, request, jsonify, session, current_app
from db import get_db_connection
from decorators import role_required
from decimal import Decimal, InvalidOperation
from PIL import Image, UnidentifiedImageError
from io import BytesIO
import os
import uuid
import re


# --------------------------------------------------
# SECTION 1: PRODUCT SETTINGS
# --------------------------------------------------

products_bp = Blueprint("products", __name__, url_prefix="/api/products")

ALLOWED_IMAGE_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024
MAX_PRODUCT_IMAGES = 5


# --------------------------------------------------
# SECTION 2: PRODUCT HELPERS
# --------------------------------------------------

def generate_slug(name):
    slug = name.lower().strip()
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    return slug.strip("-")


def serialize_product_prices(products):
    for product in products:
        if product.get("price") is not None:
            product["price"] = float(product["price"])

        if product.get("original_price") is not None:
            product["original_price"] = float(product["original_price"])

    return products


# --------------------------------------------------
# SECTION 3: SAVE AND VALIDATE MULTIPLE IMAGES
# --------------------------------------------------

def save_product_image(image_file):

    if not image_file or not image_file.filename:
        raise ValueError("Please select a product image")

    extension = image_file.filename.rsplit(".", 1)[-1].lower()

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError("Only JPG, JPEG, PNG and WEBP images are allowed")

    image_file.stream.seek(0)
    image_data = image_file.read(MAX_IMAGE_SIZE + 1)

    if not image_data:
        raise ValueError("The selected image is empty")

    if len(image_data) > MAX_IMAGE_SIZE:
        raise ValueError("Each image must be less than 5 MB")

    try:
        image = Image.open(BytesIO(image_data))
        image.verify()

        valid_formats = {
            "jpg": "JPEG",
            "jpeg": "JPEG",
            "png": "PNG",
            "webp": "WEBP"
        }

        if image.format != valid_formats[extension]:
            raise ValueError("Image content does not match its extension")

    except (UnidentifiedImageError, OSError):
        raise ValueError("The uploaded file is not a valid image")

    filename = f"{uuid.uuid4().hex}.{extension}"

    upload_folder = os.path.join(
        current_app.root_path,
        "static",
        "uploads",
        "products"
    )

    os.makedirs(upload_folder, exist_ok=True)

    file_path = os.path.join(upload_folder, filename)

    with open(file_path, "wb") as output:
        output.write(image_data)

    image_url = f"/static/uploads/products/{filename}"

    return image_url, file_path


def get_uploaded_images():
    """Accept multiple images from the images field."""

    images = request.files.getlist("images")

    # Support the old single-image field as well.
    if not images:
        single_image = request.files.get("image")

        if single_image and single_image.filename:
            images = [single_image]

    return [
        image for image in images
        if image and image.filename
    ]


def attach_product_images(cursor, products):
    """Attach all images, primary image and image count to products."""

    if not products:
        return products

    product_ids = [product["id"] for product in products]

    placeholders = ",".join(["%s"] * len(product_ids))

    cursor.execute(
        f"""
        SELECT id, product_id, image_url, is_primary
        FROM product_images
        WHERE product_id IN ({placeholders})
        ORDER BY is_primary DESC, id ASC
        """,
        tuple(product_ids)
    )

    image_rows = cursor.fetchall()

    images_by_product = {}

    for image in image_rows:
        product_id = image["product_id"]

        if product_id not in images_by_product:
            images_by_product[product_id] = []

        images_by_product[product_id].append({
            "id": image["id"],
            "image_url": image["image_url"],
            "is_primary": bool(image["is_primary"])
        })

    for product in products:
        product_images = images_by_product.get(product["id"], [])

        product["images"] = product_images
        product["image_count"] = len(product_images)

        primary_image = next(
            (
                image["image_url"]
                for image in product_images
                if image["is_primary"]
            ),
            product_images[0]["image_url"] if product_images else None
        )

        # Keep image_url for compatibility with existing frontend code.
        product["image_url"] = primary_image

    return products


def insert_product_images(cursor, product_id, image_files):
    """Save image files and insert their database records."""

    saved_paths = []

    cursor.execute(
        """
        SELECT COUNT(*) AS total
        FROM product_images
        WHERE product_id = %s
        """,
        (product_id,)
    )

    existing_count = cursor.fetchone()["total"]

    if existing_count + len(image_files) > MAX_PRODUCT_IMAGES:
        raise ValueError(
            f"A product can have a maximum of {MAX_PRODUCT_IMAGES} images"
        )

    for image_file in image_files:
        image_url, file_path = save_product_image(image_file)
        saved_paths.append(file_path)

        is_primary = 1 if existing_count == 0 and len(saved_paths) == 1 else 0

        cursor.execute(
            """
            INSERT INTO product_images (
                product_id,
                image_url,
                is_primary
            )
            VALUES (%s, %s, %s)
            """,
            (product_id, image_url, is_primary)
        )

    return saved_paths


# --------------------------------------------------
# SECTION 4: CREATE PRODUCT WITH MULTIPLE IMAGES
# --------------------------------------------------

@products_bp.route("", methods=["POST"])
@role_required("seller")
def create_product():

    data = request.form

    name = data.get("name", "").strip()
    description = data.get("description", "")
    category_id = data.get("category_id")
    price = data.get("price")
    original_price = data.get("original_price")
    stock_quantity = data.get("stock_quantity", 0)

    image_files = get_uploaded_images()

    if not name or category_id is None or price is None:
        return jsonify({
            "message": "Name, category and price are required"
        }), 400

    if not image_files:
        return jsonify({
            "message": "Please select at least one product image"
        }), 400

    if len(image_files) > MAX_PRODUCT_IMAGES:
        return jsonify({
            "message": f"You can upload a maximum of {MAX_PRODUCT_IMAGES} images"
        }), 400

    if len(name) > 200:
        return jsonify({
            "message": "Product name cannot exceed 200 characters"
        }), 400

    if not isinstance(description, str):
        return jsonify({
            "message": "Description must be text"
        }), 400

    try:
        category_id = int(category_id)
        stock_quantity = int(stock_quantity)
        price = Decimal(str(price))

        if original_price == "":
            original_price = None

        if original_price is not None:
            original_price = Decimal(str(original_price))

        if category_id <= 0 or stock_quantity < 0:
            raise ValueError

        if (
            not price.is_finite()
            or price <= 0
            or price > Decimal("99999999.99")
            or price.as_tuple().exponent < -2
        ):
            raise ValueError

        if original_price is not None:
            if (
                not original_price.is_finite()
                or original_price <= 0
                or original_price > Decimal("99999999.99")
                or original_price.as_tuple().exponent < -2
            ):
                raise ValueError

    except (ValueError, TypeError, InvalidOperation):
        return jsonify({
            "message": "Enter valid category, price and stock values"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    saved_paths = []

    try:
        cursor.execute(
            """
            SELECT id, plan_id
            FROM seller_profiles
            WHERE user_id = %s
            FOR UPDATE
            """,
            (session["user_id"],)
        )

        seller = cursor.fetchone()

        if not seller:
            return jsonify({"message": "Seller profile not found"}), 404

        cursor.execute(
            "SELECT id FROM categories WHERE id = %s",
            (category_id,)
        )

        if not cursor.fetchone():
            return jsonify({"message": "Invalid category"}), 400

        cursor.execute(
            "SELECT listing_limit FROM seller_plans WHERE id = %s",
            (seller["plan_id"],)
        )

        plan = cursor.fetchone()

        if not plan:
            return jsonify({"message": "Seller plan not found"}), 400

        cursor.execute(
            "SELECT COUNT(*) AS total FROM products WHERE seller_id = %s",
            (seller["id"],)
        )

        if cursor.fetchone()["total"] >= plan["listing_limit"]:
            return jsonify({
                "message": "Your plan's product listing limit has been reached"
            }), 403

        base_slug = generate_slug(name)

        if not base_slug:
            return jsonify({
                "message": "Product name must contain letters or numbers"
            }), 400

        slug = base_slug
        suffix = 1

        while True:
            cursor.execute(
                "SELECT id FROM products WHERE slug = %s",
                (slug,)
            )

            if not cursor.fetchone():
                break

            suffix += 1
            slug = f"{base_slug}-{suffix}"

        cursor.execute(
            """
            INSERT INTO products (
                seller_id,
                category_id,
                name,
                slug,
                description,
                price,
                original_price,
                stock_quantity,
                status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'pending')
            """,
            (
                seller["id"],
                category_id,
                name,
                slug,
                description,
                price,
                original_price,
                stock_quantity
            )
        )

        product_id = cursor.lastrowid

        saved_paths = insert_product_images(
            cursor,
            product_id,
            image_files
        )

        cursor.execute(
            """
            SELECT id, image_url, is_primary
            FROM product_images
            WHERE product_id = %s
            ORDER BY is_primary DESC, id ASC
            """,
            (product_id,)
        )

        images = cursor.fetchall()

        connection.commit()

        return jsonify({
            "message": "Product and images uploaded successfully. Waiting for admin approval.",
            "product_id": product_id,
            "name": name,
            "slug": slug,
            "images": images,
            "image_count": len(images),
            "image_url": images[0]["image_url"] if images else None,
            "status": "pending"
        }), 201

    except ValueError as error:
        connection.rollback()

        for path in saved_paths:
            if os.path.exists(path):
                os.remove(path)

        return jsonify({"message": str(error)}), 400

    except Exception as error:
        connection.rollback()
        print("Product creation error:", error)

        for path in saved_paths:
            if os.path.exists(path):
                os.remove(path)

        return jsonify({
            "message": "Unable to create product"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 5: SELLER PRODUCT DASHBOARD
# --------------------------------------------------

@products_bp.route("/seller/dashboard", methods=["GET"])
@role_required("seller")
def seller_dashboard():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, store_name
            FROM seller_profiles
            WHERE user_id = %s
            """,
            (session["user_id"],)
        )

        seller = cursor.fetchone()

        if not seller:
            return jsonify({"message": "Seller profile not found"}), 404

        cursor.execute(
            """
            SELECT
                COUNT(*) AS total_products,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_products,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_products,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_products,
                SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) AS out_of_stock
            FROM products
            WHERE seller_id = %s
            """,
            (seller["id"],)
        )

        statistics = cursor.fetchone()

        for key in statistics:
            statistics[key] = int(statistics[key] or 0)

        cursor.execute(
            """
            SELECT
                p.id,
                p.name,
                p.slug,
                p.description,
                p.category_id,
                c.name AS category_name,
                p.price,
                p.original_price,
                p.stock_quantity,
                p.status,
                p.created_at
            FROM products p
            JOIN categories c ON c.id = p.category_id
            WHERE p.seller_id = %s
            ORDER BY p.created_at DESC
            """,
            (seller["id"],)
        )

        products = cursor.fetchall()
        products = attach_product_images(cursor, products)
        products = serialize_product_prices(products)

        return jsonify({
            "seller": seller,
            "statistics": statistics,
            "products": products
        }), 200

    except Exception as error:
        print("Seller product dashboard error:", error)

        return jsonify({
            "message": "Unable to fetch seller dashboard"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 6: UPDATE SELLER PRODUCT STOCK
# --------------------------------------------------

@products_bp.route("/seller/<int:product_id>/stock", methods=["PATCH"])
@role_required("seller")
def update_product_stock(product_id):

    data = request.get_json(silent=True) or {}
    stock_quantity = data.get("stock_quantity")

    if (
        not isinstance(stock_quantity, int)
        or isinstance(stock_quantity, bool)
        or stock_quantity < 0
    ):
        return jsonify({
            "message": "Stock quantity must be a non-negative integer"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM seller_profiles WHERE user_id = %s",
            (session["user_id"],)
        )

        seller = cursor.fetchone()

        if not seller:
            return jsonify({"message": "Seller profile not found"}), 404

        cursor.execute(
            """
            SELECT id, stock_quantity, has_variants
            FROM products
            WHERE id = %s AND seller_id = %s
            FOR UPDATE
            """,
            (product_id, seller["id"])
        )

        product = cursor.fetchone()

        if not product:
            return jsonify({"message": "Product not found"}), 404

        if product["has_variants"]:
            return jsonify({
                "message": "This product uses variants. Update variant stock separately."
            }), 400

        old_stock = product["stock_quantity"]
        difference = stock_quantity - old_stock

        cursor.execute(
            """
            UPDATE products
            SET stock_quantity = %s
            WHERE id = %s AND seller_id = %s
            """,
            (stock_quantity, product_id, seller["id"])
        )

        if difference != 0:
            cursor.execute(
                """
                INSERT INTO inventory_history (
                    product_id,
                    seller_id,
                    change_type,
                    quantity_before,
                    quantity_changed,
                    quantity_after,
                    reason
                )
                VALUES (%s, %s, 'adjustment', %s, %s, %s, %s)
                """,
                (
                    product_id,
                    seller["id"],
                    old_stock,
                    difference,
                    stock_quantity,
                    "Seller updated product stock"
                )
            )

        connection.commit()

        return jsonify({
            "message": "Product stock updated successfully",
            "product_id": product_id,
            "previous_stock": old_stock,
            "stock_quantity": stock_quantity
        }), 200

    except Exception as error:
        connection.rollback()
        print("Stock update error:", error)

        return jsonify({
            "message": "Unable to update product stock"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 7: EDIT PRODUCT AND ADD MORE IMAGES
# --------------------------------------------------

@products_bp.route("/seller/<int:product_id>", methods=["PATCH"])
@role_required("seller")
def update_seller_product(product_id):

    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        image_files = get_uploaded_images()
    else:
        data = request.get_json(silent=True) or {}
        image_files = []

    allowed_fields = [
        "name",
        "description",
        "category_id",
        "price",
        "original_price"
    ]

    if not any(field in data for field in allowed_fields) and not image_files:
        return jsonify({
            "message": "No valid product details or images provided"
        }), 400

    if len(image_files) > MAX_PRODUCT_IMAGES:
        return jsonify({
            "message": f"You can add a maximum of {MAX_PRODUCT_IMAGES} images at once"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    saved_paths = []

    try:
        cursor.execute(
            "SELECT id FROM seller_profiles WHERE user_id = %s",
            (session["user_id"],)
        )

        seller = cursor.fetchone()

        if not seller:
            return jsonify({"message": "Seller profile not found"}), 404

        cursor.execute(
            """
            SELECT id
            FROM products
            WHERE id = %s AND seller_id = %s
            FOR UPDATE
            """,
            (product_id, seller["id"])
        )

        product = cursor.fetchone()

        if not product:
            return jsonify({"message": "Product not found"}), 404

        updates = []
        values = []

        if "name" in data:
            name = str(data["name"]).strip()

            if not name or len(name) > 200:
                return jsonify({
                    "message": "Product name must contain 1 to 200 characters"
                }), 400

            updates.append("name = %s")
            values.append(name)

        if "description" in data:
            description = data["description"]

            if not isinstance(description, str):
                return jsonify({"message": "Description must be text"}), 400

            updates.append("description = %s")
            values.append(description)

        if "category_id" in data:
            try:
                category_id = int(data["category_id"])

                if category_id <= 0:
                    raise ValueError

            except (ValueError, TypeError):
                return jsonify({"message": "Invalid category ID"}), 400

            cursor.execute(
                "SELECT id FROM categories WHERE id = %s",
                (category_id,)
            )

            if not cursor.fetchone():
                return jsonify({"message": "Invalid category"}), 400

            updates.append("category_id = %s")
            values.append(category_id)

        if "price" in data:
            try:
                price = Decimal(str(data["price"]))

                if (
                    not price.is_finite()
                    or price <= 0
                    or price > Decimal("99999999.99")
                    or price.as_tuple().exponent < -2
                ):
                    raise ValueError

            except (ValueError, TypeError, InvalidOperation):
                return jsonify({"message": "Invalid product price"}), 400

            updates.append("price = %s")
            values.append(price)

        if "original_price" in data:
            original_price = data["original_price"]

            if original_price == "":
                original_price = None

            if original_price is not None:
                try:
                    original_price = Decimal(str(original_price))

                    if (
                        not original_price.is_finite()
                        or original_price <= 0
                        or original_price > Decimal("99999999.99")
                        or original_price.as_tuple().exponent < -2
                    ):
                        raise ValueError

                except (ValueError, TypeError, InvalidOperation):
                    return jsonify({
                        "message": "Invalid original price"
                    }), 400

            updates.append("original_price = %s")
            values.append(original_price)

        if updates:
            updates.append("status = 'pending'")
            values.extend([product_id, seller["id"]])

            cursor.execute(
                f"""
                UPDATE products
                SET {", ".join(updates)}
                WHERE id = %s AND seller_id = %s
                """,
                tuple(values)
            )

        # Add images without deleting the existing images.
        if image_files:
            saved_paths = insert_product_images(
                cursor,
                product_id,
                image_files
            )

        if updates or image_files:
            cursor.execute(
                """
                UPDATE products
                SET status = 'pending'
                WHERE id = %s AND seller_id = %s
                """,
                (product_id, seller["id"])
            )

        cursor.execute(
            """
            SELECT id, image_url, is_primary
            FROM product_images
            WHERE product_id = %s
            ORDER BY is_primary DESC, id ASC
            """,
            (product_id,)
        )

        images = cursor.fetchall()

        connection.commit()

        return jsonify({
            "message": "Product updated successfully. Waiting for admin approval.",
            "product_id": product_id,
            "images": images,
            "image_count": len(images),
            "image_url": images[0]["image_url"] if images else None,
            "status": "pending"
        }), 200

    except ValueError as error:
        connection.rollback()

        for path in saved_paths:
            if os.path.exists(path):
                os.remove(path)

        return jsonify({"message": str(error)}), 400

    except Exception as error:
        connection.rollback()
        print("Product update error:", error)

        for path in saved_paths:
            if os.path.exists(path):
                os.remove(path)

        return jsonify({
            "message": "Unable to update product"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 8: ADMIN VIEWS PENDING PRODUCTS
# --------------------------------------------------

@products_bp.route("/admin/pending", methods=["GET"])
@role_required("admin")
def get_pending_products():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                p.id,
                p.seller_id,
                p.category_id,
                p.name,
                p.slug,
                p.description,
                p.price,
                p.original_price,
                p.stock_quantity,
                p.created_at
            FROM products p
            WHERE p.status = 'pending'
            ORDER BY p.created_at DESC
            """
        )

        products = cursor.fetchall()
        products = attach_product_images(cursor, products)
        products = serialize_product_prices(products)

        return jsonify({
            "total": len(products),
            "products": products
        }), 200

    except Exception as error:
        print("Pending products error:", error)

        return jsonify({
            "message": "Unable to fetch pending products"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 9: ADMIN APPROVES OR REJECTS PRODUCT
# --------------------------------------------------

@products_bp.route("/admin/<int:product_id>/review", methods=["PATCH"])
@role_required("admin")
def review_product(product_id):

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    if new_status not in ["approved", "rejected"]:
        return jsonify({
            "message": "Status must be approved or rejected"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, status
            FROM products
            WHERE id = %s
            FOR UPDATE
            """,
            (product_id,)
        )

        product = cursor.fetchone()

        if not product:
            return jsonify({"message": "Product not found"}), 404

        if product["status"] != "pending":
            return jsonify({
                "message": "This product has already been reviewed",
                "current_status": product["status"]
            }), 400

        cursor.execute(
            """
            UPDATE products
            SET status = %s
            WHERE id = %s AND status = 'pending'
            """,
            (new_status, product_id)
        )

        connection.commit()

        return jsonify({
            "message": f"Product {new_status} successfully",
            "product_id": product_id,
            "status": new_status
        }), 200

    except Exception as error:
        connection.rollback()
        print("Product review error:", error)

        return jsonify({
            "message": "Unable to review product"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 10: BUYER VIEWS APPROVED PRODUCTS
# --------------------------------------------------

@products_bp.route("", methods=["GET"])
def get_approved_products():

    search = request.args.get("search", "").strip()
    category_id = request.args.get("category_id", type=int)
    sort = request.args.get("sort", "newest")

    sort_options = {
        "newest": "p.created_at DESC",
        "price_low": "p.price ASC",
        "price_high": "p.price DESC",
        "name": "p.name ASC"
    }

    if sort not in sort_options:
        return jsonify({"message": "Invalid sort option"}), 400

    if category_id is not None and category_id <= 0:
        return jsonify({"message": "Invalid category ID"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
            SELECT
                p.id,
                p.name,
                p.slug,
                p.description,
                p.price,
                p.original_price,
                p.stock_quantity,
                p.category_id,
                c.name AS category_name,
                sp.store_name AS seller_name,
                p.created_at
            FROM products p
            JOIN categories c ON p.category_id = c.id
            JOIN seller_profiles sp ON p.seller_id = sp.id
            WHERE p.status = 'approved'
        """

        params = []

        if search:
            query += " AND p.name LIKE %s"
            params.append(f"%{search}%")

        if category_id is not None:
            query += " AND p.category_id = %s"
            params.append(category_id)

        query += f" ORDER BY {sort_options[sort]}"

        cursor.execute(query, tuple(params))

        products = cursor.fetchall()
        products = attach_product_images(cursor, products)
        products = serialize_product_prices(products)

        return jsonify({
            "total": len(products),
            "products": products
        }), 200

    except Exception as error:
        print("Product listing error:", error)

        return jsonify({
            "message": "Unable to fetch products"
        }), 500

    finally:
        cursor.close()
        connection.close()


# --------------------------------------------------
# SECTION 11: BUYER VIEWS ONE APPROVED PRODUCT
# --------------------------------------------------

@products_bp.route("/<int:product_id>", methods=["GET"])
def get_product_details(product_id):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                p.id,
                p.name,
                p.slug,
                p.description,
                p.price,
                p.original_price,
                p.stock_quantity,
                p.category_id,
                c.name AS category_name,
                sp.store_name AS seller_name,
                p.created_at
            FROM products p
            JOIN categories c ON p.category_id = c.id
            JOIN seller_profiles sp ON p.seller_id = sp.id
            WHERE p.id = %s AND p.status = 'approved'
            """,
            (product_id,)
        )

        product = cursor.fetchone()

        if not product:
            return jsonify({"message": "Product not found"}), 404

        attach_product_images(cursor, [product])
        serialize_product_prices([product])

        return jsonify({
            "product": product
        }), 200

    except Exception as error:
        print("Product details error:", error)

        return jsonify({
            "message": "Unable to fetch product details"
        }), 500

    finally:
        cursor.close()
        connection.close()
