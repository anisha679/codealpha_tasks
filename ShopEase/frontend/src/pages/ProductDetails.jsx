import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

function ProductDetails() {

  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    const fetchProduct = async () => {

      try {
        const response = await fetch(
          `http://localhost:5000/api/products/${id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Product not found.");
        }

        setProduct(data);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }

    };

    fetchProduct();

  }, [id]);

  if (loading) {
    return <h2 className="empty-message">Loading Product...</h2>;
  }

  if (error || !product) {
    return (
      <div className="empty-message">
        <h2>{error || "Product Not Found"}</h2>
        <Link to="/products">Back to Products</Link>
      </div>
    );
  }

  return (
    <div className="product-details">

      <div className="details-image">
        <img src={product.image} alt={product.name} />
      </div>

      <div className="details-content">

        <p className="category">{product.category}</p>

        <h1>{product.name}</h1>

        <h2>₹{product.price}</h2>

        <del>₹{product.oldPrice}</del>

        <p>{product.description}</p>

        <p>
          Available Stock: {product.stock}
        </p>

        <button
          disabled={product.stock < 1}
          onClick={() => addToCart(product)}
        >
          {product.stock < 1 ? "Out of Stock" : "Add to Cart"}
        </button>

        <Link to="/cart" className="details-link">
          Go to Cart
        </Link>

      </div>

    </div>
  );
}

export default ProductDetails;