import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider } from "antd";
import "bootstrap/dist/css/bootstrap.min.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./App.css";
import App from "./App";

const theme = {
  token: {
    colorPrimary: "#1c6b62",
    fontFamily: "'Plus Jakarta Sans Variable', system-ui, sans-serif",
    borderRadius: 8,
    controlHeight: 40,
  },
};

// Pop-up messages (message.success, etc.) use the same theme
ConfigProvider.config({ holderRender: (children) => <ConfigProvider theme={theme}>{children}</ConfigProvider> });

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider theme={theme}>
        <App />
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
