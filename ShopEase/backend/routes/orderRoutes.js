const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// CUSTOMER: PLACE ORDER
router.post("/", protect, async (req, res) => {
  try {
    const { items, address, phone, payment } = req.body;

    if (!items || items.length === 0 || !address || !phone || !payment) {
      return res.status(400).json({
        message: "Please provide all order details."
      });
    }

    let total = 0;
    const orderItems = [];
    const productsToUpdate = [];

    // Validate products and stock
    for (const item of items) {
      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Invalid product quantity."
        });
      }

      const product = await Product.findById(item.product);

      if (!product) {
        return res.status(404).json({
          message: "Product not found."
        });
      }

      if (product.stock < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`
        });
      }

      total += product.price * quantity;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity
      });

      productsToUpdate.push({ product, quantity });
    }

    // Create order
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      total,
      address,
      phone,
      payment,
      status: "Pending"
    });

    // Reduce product stock
    for (const item of productsToUpdate) {
      item.product.stock -= item.quantity;
      await item.product.save();
    }

    res.status(201).json({
      message: "Order placed successfully!",
      order
    });

  } catch (error) {
    res.status(500).json({
      message: error.message || "Unable to place order."
    });
  }
});

// CUSTOMER: VIEW OWN ORDERS
router.get("/my-orders", protect, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    res.json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ADMIN: VIEW ALL ORDERS
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ADMIN: UPDATE ORDER STATUS
router.put("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const allowedStatuses = [
      "Pending",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status."
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found."
      });
    }

    order.status = status;
    await order.save();

    res.json({
      message: "Order status updated successfully.",
      order
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;