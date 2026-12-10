import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

function Orders() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/orders/my-orders",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to load orders.");
        return;
      }

      setOrders(data);
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetchOrders();
  }, [token]);

  if (loading) {
    return <div className="empty-message">Loading your orders...</div>;
  }

  return (
    <div className="orders-page">
      <h1>My Orders</h1>

      {error && <p className="form-message">{error}</p>}

      {!error && orders.length === 0 && (
        <div className="empty-message">
          <h2>No orders yet!</h2>
          <p>Your orders will appear here after checkout.</p>

          <button onClick={() => navigate("/products")}>
            Start Shopping
          </button>
        </div>
      )}

      <div className="orders-list">
        {orders.map((order) => (
          <div className="order-card" key={order._id}>
            <h3>Order ID: {order._id}</h3>

            <p>
              <strong>Order Date:</strong>{" "}
              {new Date(order.createdAt).toLocaleDateString()}
            </p>

            <p>
              <strong>Order Status:</strong> {order.status}
            </p>

            <p>
              <strong>Delivery Address:</strong> {order.address}
            </p>

            <p>
              <strong>Phone:</strong> {order.phone}
            </p>

            <p>
              <strong>Payment:</strong> {order.payment}
            </p>

            <h4>Products</h4>

            {order.items?.map((item, index) => (
              <div className="order-item" key={index}>
                <span>{item.name}</span>
                <span>Quantity: {item.quantity}</span>
                <span>₹{item.price * item.quantity}</span>
              </div>
            ))}

            <h3 className="order-total">
              Total Amount: ₹{order.total}
            </h3>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Orders;