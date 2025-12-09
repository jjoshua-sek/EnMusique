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
import Background from "./pages/background";
import Navbar from "./components/Navbar";
import "./style.css"

function App() {
  return (
    <BrowserRouter>
      <div className="App">
        <Navbar />
        <Routes>
          <Route path="/" element={<><Background /><Home /></>} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/Add" element={<Add />} />
          <Route path="/Update/:id" element={<Update />} />
          <Route path="/signup" element={<SignUp />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;