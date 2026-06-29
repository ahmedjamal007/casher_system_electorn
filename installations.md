# Restaurant Cashier POS — Installation Guide

Desktop POS for restaurants. Built with Electron + React. Supports **Windows 7 SP1** and newer.

---

## System requirements

### Cashier / restaurant PC (runtime)

| Item | Requirement |
|------|-------------|
| OS | Windows 7 SP1 (64-bit recommended), Windows 8, 8.1, 10, or 11 |
| RAM | 2 GB minimum, 4 GB recommended |
| Disk | 500 MB free space |
| Display | 1280×720 or higher |
| Printer | Epson TM-T20II or any Windows-supported thermal/receipt printer |
| Other | .NET / Visual C++ runtime (usually already installed on Windows) |

> **Windows 7 note:** This app uses **Electron 22.3.27**, the last Electron version that supports Windows 7. Install **Windows 7 Service Pack 1** and all important Windows updates before installing the POS.

### Developer PC (build the `.exe`)

| Item | Requirement |
|------|-------------|
| OS | Windows 10 or 11 (64-bit) |
| Node.js | 18.x or 20.x LTS |
| npm | 9+ |
| Tools | Python 3 + Visual Studio Build Tools (for `better-sqlite3` native module) |

---

## End-user installation (restaurant)

### 1. Download the installer

Get the setup file from your vendor, for example:

```text
Restaurant Cashier POS-Setup-1.0.0-x64.exe
```

### 2. Run the installer

1. Double-click the `.exe` file.
2. If Windows shows a security warning, click **Run** / **More info → Run anyway** (depends on your Windows version).
3. Choose the install folder (default is fine).
4. Finish the wizard.
5. Launch **Restaurant Cashier POS** from the desktop or Start menu.

### 3. First login

On first run the app creates a local database automatically.

Default accounts (change these after first login):

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Cashier | `cashier` | `cashier123` |

### 4. Configure the printer (Epson TM-T20II)

1. Connect the printer by USB and install the **Epson TM-T20II** driver from Epson.
2. Open **Control Panel → Devices and Printers**.
3. Right-click **Epson TM-T20II** → **Set as default printer**.
4. Open **Printing preferences**:
   - Paper width: **80 mm**
   - Paper length: **Auto / as per page**
   - Top margin: **0**
   - Paper cut: **Cut per page** (optional)

### 5. Restaurant settings

1. Log in as **admin**.
2. Go to **Settings**.
3. Set restaurant name and logo.
4. Save.

### 6. Where data is stored

The SQLite database and settings are saved locally:

```text
C:\Users\<YourUser>\AppData\Roaming\restaurant-pos\
```

- Database file: `restaurant-pos.sqlite`
- Uninstalling the app does **not** delete this folder by default (your sales data is kept).

---

## Developer: build the Windows `.exe`

### 1. Clone / open the project

```powershell
cd "C:\path\to\restaurant-pos"
```

### 2. Install dependencies

```powershell
npm install
```

If you previously used an older version of this project, do a clean install first:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
```

This also rebuilds `better-sqlite3` for Electron 22 via `postinstall`.

If native rebuild fails, run manually:

```powershell
npm run rebuild
```

### 3. Build the installer

**64-bit (recommended for Windows 7 SP1 x64 and newer):**

```powershell
npm run dist
```

**32-bit (old Windows 7 32-bit PCs):**

```powershell
npm run dist:win32
```

**Both architectures:**

```powershell
npm run dist:all
```

### 4. Output files

Installers are created in:

```text
release\
```

Example:

```text
release\Restaurant Cashier POS-Setup-1.0.0-x64.exe
```

Copy this file to the restaurant PC and install.

---

## Development mode (no installer)

Run the React dev server and Electron together:

```powershell
npm run dev
```

Or build React first, then run Electron:

```powershell
npm run build
npm run electron
```

---

## Uninstall

1. **Control Panel → Programs and Features**
2. Select **Restaurant Cashier POS**
3. Click **Uninstall**

To remove sales data as well, delete:

```text
C:\Users\<YourUser>\AppData\Roaming\restaurant-pos\
```

---

## Troubleshooting

### App does not start on Windows 7

- Install **Windows 7 Service Pack 1**.
- Install **Visual C++ Redistributable 2015–2022 (x64)** from Microsoft.
- Use the **x64** installer on 64-bit Windows, or `dist:win32` build on 32-bit Windows.

### Blank receipt or long blank paper

- Set Epson as **default printer** in Windows.
- In Epson preferences: paper **80 mm**, length **Auto / as per page**, top margin **0**.
- See printer section above.

### `better-sqlite3` / build errors on developer PC

Install build tools, then rebuild:

```powershell
npm install --global windows-build-tools
npm run rebuild
npm run dist
```

Or install **Visual Studio Build Tools** with **Desktop development with C++** workload.

### White / empty window after install

- Rebuild the React app before packaging: `npm run build`
- Then run `npm run dist` again.

---

## Version notes

| Component | Version | Why |
|-----------|---------|-----|
| Electron | 22.3.27 | Last version with Windows 7 support |
| better-sqlite3 | 9.6.0 | Compatible with Electron 22 (Node 16) |
| Installer | NSIS | Standard Windows setup wizard |

---

## Quick command reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Development mode |
| `npm run build` | Build React UI only |
| `npm run dist` | Build 64-bit Windows installer |
| `npm run dist:win32` | Build 32-bit Windows installer |
| `npm run dist:all` | Build both installers |
| `npm run rebuild` | Rebuild native SQLite module |

---

## Support checklist for new PCs

- [ ] Windows 7 SP1 or newer
- [ ] Install POS from `.exe`
- [ ] Change default admin password
- [ ] Install Epson driver
- [ ] Set thermal printer as default
- [ ] Test print from cashier screen
- [ ] Add products and cashiers in admin panel
