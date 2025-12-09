import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Add from "./pages/Add";
import Update from "./pages/Update";
import Background from "./pages/background";
import Navbar from "./components/Navbar";
import "./style.css"

function App() {
  return (
    <div className="App">
      <Navbar />
      <Background />
      <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/Add" element={<Add />} />
        <Route path="/Update/:id" element={<Update />} />
      </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;