import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

function AdminDashboard() {
  const { token } = useAuth();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("products");
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    category: "",
    price: "",
    oldPrice: "",
    image: "",
    description: "",
    stock: 50
  });

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/products");
      const data = await response.json();

      if (response.ok) setProducts(data);
    } catch (error) {
      setMessage("Unable to load products.");
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/orders", {
        headers
      });

      const data = await response.json();

      if (response.ok) setOrders(data);
      else setMessage(data.message || "Unable to load orders.");
    } catch (error) {
      setMessage("Unable to load orders.");
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setEditId(null);

    setForm({
      name: "",
      category: "",
      price: "",
      oldPrice: "",
      image: "",
      description: "",
      stock: 50
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const url = editId
        ? `http://localhost:5000/api/products/${editId}`
        : "http://localhost:5000/api/products";

      const response = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers,
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          oldPrice: Number(form.oldPrice) || 0,
          stock: Number(form.stock)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Product operation failed.");
        return;
      }

      setMessage(editId ? "Product updated successfully!" : "Product added successfully!");

      resetForm();
      fetchProducts();
    } catch (error) {
      setMessage("Server connection failed.");
    }
  };

  const handleEdit = (product) => {
    setEditId(product._id);

    setForm({
      name: product.name || "",
      category: product.category || "",
      price: product.price || "",
      oldPrice: product.oldPrice || "",
      image: product.image || "",
      description: product.description || "",
      stock: product.stock ?? 50
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${id}`,
        {
          method: "DELETE",
          headers
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage("Product deleted successfully!");
        fetchProducts();
      } else {
        setMessage(data.message || "Unable to delete product.");
      }
    } catch (error) {
      setMessage("Server connection failed.");
    }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/orders/${id}/status`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage("Order status updated!");
        fetchOrders();
      } else {
        setMessage(data.message || "Unable to update order.");
      }
    } catch (error) {
      setMessage("Server connection failed.");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage your ShopEase store</p>
        </div>
      </div>

      <div className="admin-stats">
        <div className="stat-card">
          <h3>Total Products</h3>
          <h2>{products.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Orders</h3>
          <h2>{orders.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Pending Orders</h3>
          <h2>{orders.filter((order) => order.status === "Pending").length}</h2>
        </div>
      </div>

      <div className="admin-tabs">
        <button
          className={activeTab === "products" ? "active" : ""}
          onClick={() => setActiveTab("products")}
        >
          Manage Products
        </button>

        <button
          className={activeTab === "orders" ? "active" : ""}
          onClick={() => setActiveTab("orders")}
        >
          Manage Orders
        </button>
      </div>

      {message && <p className="form-message">{message}</p>}

      {activeTab === "products" && (
        <section className="admin-section">
          <h2>{editId ? "Edit Product" : "Add New Product"}</h2>

          <form className="admin-form" onSubmit={handleSubmit}>
            <input
              name="name"
              placeholder="Product Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              name="category"
              placeholder="Category"
              value={form.category}
              onChange={handleChange}
              required
            />

            <input
              type="number"
              name="price"
              placeholder="Price"
              value={form.price}
              onChange={handleChange}
              min="0"
              required
            />

            <input
              type="number"
              name="oldPrice"
              placeholder="Old Price"
              value={form.oldPrice}
              onChange={handleChange}
              min="0"
            />

            <input
              type="number"
              name="stock"
              placeholder="Available Stock"
              value={form.stock}
              onChange={handleChange}
              min="0"
              required
            />

            <input
              name="image"
              placeholder="Product Image URL"
              value={form.image}
              onChange={handleChange}
            />

            {form.image && (
              <div className="image-preview">
                <p>Image Preview</p>
                <img
                  src={form.image}
                  alt="Product Preview"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            <textarea
              name="description"
              placeholder="Product Description"
              value={form.description}
              onChange={handleChange}
              required
            />

            <button type="submit" className="primary-btn">
              {editId ? "Update Product" : "Add Product"}
            </button>

            {editId && (
              <button
                type="button"
                className="secondary-btn"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </form>

          <h2>All Products</h2>

          <div className="admin-product-list">
            {products.length === 0 ? (
              <p>No products available. Add your first product above.</p>
            ) : (
              products.map((product) => (
                <div className="admin-product-item" key={product._id}>
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                  <div>
                    <h3>{product.name}</h3>
                    <p>Category: {product.category}</p>
                    <p>Price: ₹{product.price}</p>
                    <p>Stock: {product.stock}</p>
                  </div>

                  <div className="admin-actions">
                    <button
                      className="edit-btn"
                      onClick={() => handleEdit(product)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(product._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {activeTab === "orders" && (
        <section className="admin-section">
          <h2>Customer Orders</h2>

          {orders.length === 0 ? (
            <p>No orders received yet.</p>
          ) : (
            orders.map((order) => (
              <div className="admin-order-item" key={order._id}>
                <h3>Order ID: {order._id}</h3>
                <p>Customer: {order.user?.name || "Customer"}</p>
                <p>Email: {order.user?.email || "Not available"}</p>
                <p>Total: ₹{order.total}</p>
                <p>Address: {order.address}</p>
                <p>Phone: {order.phone}</p>
                <p>Payment: {order.payment}</p>

                <h4>Ordered Products</h4>

                {order.items?.map((item, index) => (
                  <p key={index}>
                    {item.name} — Quantity: {item.quantity}
                  </p>
                ))}

                <p>Current Status: {order.status}</p>

                <select
                  value={order.status}
                  onChange={(e) =>
                    updateOrderStatus(order._id, e.target.value)
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}

export default AdminDashboard;