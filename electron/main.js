const path = require("path");
const { app, BrowserWindow, shell } = require("electron");

function createWindow() {
  // Okno Electron wyświetla tę samą stronę HTML co wersja przeglądarkowa.
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "Rozklady tarota",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Linki zewnętrzne otwieramy w przeglądarce, a nie w nowym oknie aplikacji.
  window.loadFile(path.join(__dirname, "..", "web", "index.html"));
  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();
  // Na macOS kliknięcie ikony w Docku otwiera okno ponownie.
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  // macOS zwykle zostawia aplikację uruchomioną po zamknięciu okna.
  if (process.platform !== "darwin") app.quit();
});
