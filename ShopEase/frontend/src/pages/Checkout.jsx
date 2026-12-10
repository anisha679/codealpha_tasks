import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

function Checkout() {
  const { cart, totalPrice, clearCart } = useCart();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("Cash on Delivery");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleCheckout = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product: item._id || item.id,
            quantity: item.quantity
          })),
          address,
          phone,
          payment
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to place order.");
        setLoading(false);
        return;
      }

      clearCart();
      alert("Order placed successfully!");
      navigate("/orders");
    } catch (error) {
      setMessage("Unable to connect to the server.");
    }

    setLoading(false);
  };

  if (cart.length === 0) {
    return (
      <div className="empty-message">
        <h2>Your cart is empty!</h2>
        <button onClick={() => navigate("/products")}>
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      <div className="checkout-container">
        <form onSubmit={handleCheckout} className="checkout-form">
          <h2>Delivery Details</h2>

          <label>Delivery Address</label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your complete delivery address"
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your phone number"
            pattern="[0-9]{10}"
            title="Enter a valid 10-digit phone number"
            required
          />

          <label>Payment Method</label>
          <select
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
          >
            <option value="Cash on Delivery">Cash on Delivery</option>
            <option value="Online Payment">Online Payment</option>
          </select>

          {message && <p className="form-message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Placing Order..." : "Place Order"}
          </button>
        </form>

        <div className="checkout-summary">
          <h2>Order Summary</h2>

          {cart.map((item) => (
            <div key={item.id} className="summary-item">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>₹{item.price * item.quantity}</span>
            </div>
          ))}

          <hr />

          <h3>Total: ₹{totalPrice}</h3>
        </div>
      </div>
    </div>
  );
}

export default Checkout;