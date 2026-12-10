import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

function ProductCard({ product }) {
  const { addToCart } = useCart();

  return (
    <div className="product-card">

      <Link to={`/product/${product._id}`}>
        <img
          src={product.image}
          alt={product.name}
        />
      </Link>

      <div className="product-info">

        <h3>{product.name}</h3>

        <p className="category">{product.category}</p>

        <div className="price">
          <span>₹{product.price}</span>
          <del>₹{product.oldPrice}</del>
        </div>

        <button onClick={() => addToCart(product)}>
          Add to Cart
        </button>

        <Link
          to={`/product/${product._id}`}
          className="details-link"
        >
          View Details
        </Link>

      </div>
    </div>
  );
}

export default ProductCard;