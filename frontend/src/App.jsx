import { Routes, Route } from "react-router-dom";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { ForgotPass } from "./pages/ForgotPass";
import { Profile } from "./pages/Profile";
function App() {

  return (
    <>
      <Routes>
        <Route path="/" element={<Landing/>} />
        <Route path="/login" element={<Login/>} />
        <Route path="/forgot-password" element={<ForgotPass />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </>
  );
}

export default App
