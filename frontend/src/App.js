import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Add from "./pages/Add";
import Update from "./pages/Update";
import SignUp from "./pages/SignUp";
import Login from "./pages/Login";
import Background from "./pages/background";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import "./style.css"

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="App">
            <Navbar />
            <Routes>
              <Route path="/" element={<><Background /><Home /></>} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/Add" element={<Add />} />
              <Route path="/Update/:id" element={<Update />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/login" element={<Login />} />
            </Routes>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;