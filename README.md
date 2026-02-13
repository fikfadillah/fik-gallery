# Gallery Foto/Desain

Web gallery modern dengan lazy loading, layout masonry, dan lightbox.

## Fitur
- **Responsive Masonry Layout**
- **Lazy Loading** dengan blur-up placeholder
- **Lightbox** support keyboard navigation & touch
- **Dark Mode** support
- **Image Optimization** (AVIF/WebP/JPG)

## Cara Penggunaan

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Proses Foto**
   Masukkan foto-foto (.png, .jpg) ke dalam folder `photo/`.
   Jalankan script untuk resize & optimasi:
   ```bash
   node scripts/process-images.js
   ```
   *Script ini akan men-generate file JSON di `src/data/photos.json` dan gambar teroptimasi di `public/images/`.*

3. **Jalankan Aplikasi**
   ```bash
   npm run dev
   ```

## Struktur Project
- `photo/`: Folder sumber foto original
- `public/images/`: Output foto teroptimasi
- `src/data/photos.json`: Metadata foto
- `index.html`: Main entry
- `style.css`: Styles
- `main.js`: Logic
