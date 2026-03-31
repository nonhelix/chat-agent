import { Sidebar } from "./components/Sidebar";
import { ChatWindow } from "./components/ChatWindow";

function App() {
  return (
    <div className="flex h-screen overflow-hidden bg-bg-primary">
      <Sidebar />
      <ChatWindow />
    </div>
  );
}

export default App;
