# DataInsight Analytics Tool (DIAT)

A powerful desktop analytics application for analyzing spreadsheet and CSV files.

## Features

- **File Support**: CSV, XLS, XLSX, ODS files
- **Drag & Drop**: Easy file import via drag and drop
- **Data Preview**: Virtualized table for large datasets
- **Summary Statistics**: Overview of file structure and content
- **Column Analytics**: Deep analysis per column type
- **Correlation Matrix**: Visualize relationships between numeric columns
- **Data Quality**: Automated quality scoring and issue detection
- **Export**: PDF, Excel, CSV, JSON, PNG reports

## Tech Stack

- **Electron** - Desktop shell (Chromium + Node.js)
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Fast builds
- **TailwindCSS** - Styling
- **SheetJS (xlsx)** - File parsing
- **Recharts** - Charts and visualizations
- **TanStack Table** - Virtualized data tables
- **Zustand** - State management

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Run in development mode
npm run dev
```

### Build

```bash
# Build the application
npm run build && npm run build:electron
```

### Output

After building, executables will be in the `dist-installer/` folder:
- **Windows**: `DIAT-Setup-1.0.0.exe` (or portable .exe)
- **macOS**: `DIAT-1.0.0.dmg`
- **Linux**: `DIAT-1.0.0.AppImage`

## Project Structure

```
diat-electron/
├── electron/           # Electron main process
│   ├── main.ts         # Main process entry
│   ├── preload.ts      # Preload script
│   └── fileHandler.ts  # File operations
├── src/                # React frontend
│   ├── components/     # UI components
│   ├── store/          # Zustand stores
│   ├── types/          # TypeScript types
│   └── lib/            # Analytics libraries
├── public/             # Static assets
└── dist-installer/     # Built executables
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+O` | Open file |
| `Ctrl+E` | Export |
| `Ctrl+,` | Settings |
| `Ctrl+W` | Close file |
| `F11` | Toggle fullscreen |

## License

MIT
