import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { RegistrationProvider } from "./context/RegistrationContext.jsx";
import { DataProvider } from "./context/DataContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <DataProvider>
          <RegistrationProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </RegistrationProvider>
        </DataProvider>
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
);
