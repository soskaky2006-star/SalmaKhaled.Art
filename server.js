require("dotenv").config();

const express = require("express");
const fs = require("fs");
const cors = require("cors");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("./cloudinary");

const app = express();

app.use(cors());
app.use(express.json());


// ===============================
// CLOUDINARY STORAGE
// ===============================

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "website-images",
        allowed_formats: ["jpg", "jpeg", "png", "webp"]
    }
});

const upload = multer({ storage: storage });


// ===============================
// GET ALL PRODUCTS
// ===============================

app.get("/api/products", (req, res) => {

    try {

        const data = fs.readFileSync("./Data/products.json", "utf8");

        const products = JSON.parse(data);

        res.json(products);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Could not load products"
        });
    }
});


// ===============================
// ADD NEW PRODUCT
// ===============================

app.post("/api/products", upload.single("image"), (req, res) => {

    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Image is required"
            });
        }

        const data = fs.readFileSync("./Data/products.json", "utf8");

        const products = JSON.parse(data);

        const newProduct = {
            id: Date.now().toString(),

            name: req.body.name,

            category: req.body.category,

            price: req.body.price,

            image: req.file.path,

            imagePublicId: req.file.filename,

            medium: req.body.medium || "",

            dimensions: req.body.dimensions || "",

            description: req.body.description || "",

            rating: 5,

            reviews: 0,

            badge: "New"
        };

        products.push(newProduct);

        fs.writeFileSync(
            "./Data/products.json",
            JSON.stringify(products, null, 2)
        );

        console.log("New product added:");
        console.log(newProduct);

        res.status(201).json(newProduct);

    } catch (error) {

        console.error("UPLOAD ERROR:", error);

        res.status(500).json({
            message: "Failed to upload product"
        });
    }
});


// ===============================
// DELETE PRODUCT
// ===============================

app.delete("/api/products/:id", async (req, res) => {

    try {

        const data = fs.readFileSync("./Data/products.json", "utf8");

        const products = JSON.parse(data);

        const productIndex = products.findIndex(
            p => p.id === req.params.id
        );

        if (productIndex === -1) {

            return res.status(404).json({
                message: "Product not found"
            });

        }

        const [removedProduct] = products.splice(productIndex, 1);

        fs.writeFileSync(
            "./Data/products.json",
            JSON.stringify(products, null, 2)
        );


        // ===============================
        // DELETE IMAGE FROM CLOUDINARY
        // ===============================

        if (removedProduct.imagePublicId) {

            try {

                await cloudinary.uploader.destroy(
                    removedProduct.imagePublicId
                );

            } catch (cloudinaryError) {

                console.error(
                    "Could not delete image from Cloudinary:",
                    cloudinaryError
                );

            }
        }


        console.log(
            "Product deleted:",
            removedProduct.id
        );

        res.status(200).json({
            message: "Deleted successfully"
        });

    } catch (error) {

        console.error("DELETE ERROR:", error);

        res.status(500).json({
            message: "Failed to delete product"
        });
    }
});


// ===============================
// SERVE FRONTEND
// ===============================

app.use(express.static("../frontend"));

app.get("/", (req, res) => {

    res.sendFile(
        __dirname + "/../frontend/web.html"
    );

});


// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
});