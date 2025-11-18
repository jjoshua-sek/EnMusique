import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Shoes from "./pages/Shoes";
import Add from "./pages/Add";
import Update from "./pages/Update";
import "./style.css"

function App() {
  return (
    <div className="App">
      <BrowserRouter>
      <Routes>
        <Route path="/" element={<Shoes />} />
        <Route path="/Add" element={<Add />} />
        <Route path="/Update/:id" element={<Update />} />
      </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;