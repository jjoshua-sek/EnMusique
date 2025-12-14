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
import UserManagement from "./pages/UserManagement";
import AuditLog from "./pages/AuditLog";
import ManageProducts from "./pages/ManageProducts";
import Cart from "./pages/Cart";
import Profile from "./pages/Profile";
import Orders from "./pages/Orders";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { AlertProvider } from "./context/AlertContext";
import "./style.css"

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AlertProvider>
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
              <Route path="/users" element={<UserManagement />} />
              <Route path="/manage-products" element={<ManageProducts />} />
              <Route path="/audit-log" element={<AuditLog />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/orders" element={<Orders />} />
            </Routes>
          </div>
        </BrowserRouter>
        </AlertProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;