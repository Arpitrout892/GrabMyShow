import AppRoutes from "./routes/AppRoutes";
import { AccountProvider } from "./context/Account";

function App() {
  return <AccountProvider><AppRoutes /></AccountProvider>;
}

export default App;
