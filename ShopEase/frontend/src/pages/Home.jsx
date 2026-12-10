import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";

function Home() {

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        const data = await response.json();

        if (response.ok) {
          setProducts(data.slice(0, 4));
        }

      } catch (error) {
        console.error("Product loading error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();

  }, []);

  return (
    <div className="home-page">

      <section className="hero">

        <div className="hero-content">

          <h1>Welcome to ShopEase</h1>

          <p>
            Discover amazing products at the best prices.
          </p>

          <Link to="/products" className="shop-btn">
            Shop Now
          </Link>

        </div>

      </section>

      <section className="featured-section">

        <h2>Featured Products</h2>

        {loading ? (

          <p>Loading Products...</p>

        ) : (

          <div className="product-grid">

            {products.map(product => (
              <ProductCard
                key={product._id}
                product={product}
              />
            ))}

          </div>

        )}

        <Link to="/products" className="view-all">
          View All Products
        </Link>

      </section>

      <section className="features">

        <div>
          <h3>🚚 Free Delivery</h3>
          <p>Free delivery on selected orders.</p>
        </div>

        <div>
          <h3>🔒 Secure Shopping</h3>
          <p>Enjoy a safe shopping experience.</p>
        </div>

        <div>
          <h3>⭐ Quality Products</h3>
          <p>Shop quality products at great prices.</p>
        </div>

      </section>

    </div>
  );
}

export default Home;