import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
<<<<<<< HEAD
=======
import { RegistrationProvider } from "./context/RegistrationContext.jsx";
import { DataProvider } from "./context/DataContext.jsx";
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
import { ToastProvider } from "./context/ToastContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
<<<<<<< HEAD
        <BrowserRouter>
          <App />
        </BrowserRouter>
=======
        <DataProvider>
          <RegistrationProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </RegistrationProvider>
        </DataProvider>
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
);
