
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import exifReader from 'exif-reader';

const INPUT_DIR = path.resolve('photo');
const OUTPUT_BASE = path.resolve('public/images');
const DATA_FILE = path.resolve('src/data/photos.json');

const SIZES = {
  gallery: { width: 800, suffix: '-gallery', quality: 80 },
  lightbox: { width: 1920, suffix: '-lightbox', quality: 80 },
  thumb: { width: 20, suffix: '-thumb', quality: 20 }
};

const FORMATS = ['avif', 'webp', 'jpg'];

async function processImages() {
  if (!fs.existsSync(OUTPUT_BASE)) {
    fs.mkdirSync(OUTPUT_BASE, { recursive: true });
  }
  
  // Ensure src/data exists
  const dataDir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const files = fs.readdirSync(INPUT_DIR).filter(file => /\.(png|jpg|jpeg|webp)$/i.test(file));
  const photoData = [];

  console.log(`Processing ${files.length} images...`);

  for (const file of files) {
    const filePath = path.join(INPUT_DIR, file);
    const fileName = path.parse(file).name;
    const outputDir = path.join(OUTPUT_BASE, fileName);

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const image = sharp(filePath);
    const metadata = await image.metadata();
    
    let exifData = {};
    if (metadata.exif) {
        try {
            exifData = exifReader(metadata.exif);
        } catch (e) {
            console.warn(`Could not read EXIF for ${file}:`, e.message);
        }
    }

    const baseData = {
      id: fileName,
      originalName: file,
      width: metadata.width,
      height: metadata.height,
      aspectRatio: metadata.width / metadata.height,
      exif: {
        camera: exifData.image?.Make ? `${exifData.image.Make} ${exifData.image.Model}` : null,
        focalLength: exifData.exif?.FocalLength,
        aperture: exifData.exif?.FNumber,
        iso: exifData.exif?.ISO,
        exposure: exifData.exif?.ExposureTime,
        date: exifData.exif?.DateTimeOriginal || metadata.birthtime
      },
      sources: {},
      placeholder: ''
    };

    // Generate Placeholder (Base64)
    const buffer = await image
      .resize(SIZES.thumb.width)
      .toFormat('webp', { quality: SIZES.thumb.quality })
      .toBuffer();
    baseData.placeholder = `data:image/webp;base64,${buffer.toString('base64')}`;

    // Generate Gallery & Lightbox versions
    for (const type of ['gallery', 'lightbox']) {
      const config = SIZES[type];
      baseData.sources[type] = {};

      for (const format of FORMATS) {
        const outputFilename = `${fileName}${config.suffix}.${format}`;
        const outputPath = path.join(outputDir, outputFilename);
        
        // Skip if already exists to save time on re-runs, unless force update needed
        if (!fs.existsSync(outputPath)) {
            let pipeline = image.clone().resize({ width: config.width, withoutEnlargement: true });
            
            if (format === 'jpg') {
                pipeline = pipeline.jpeg({ quality: config.quality, mozjpeg: true });
            } else if (format === 'webp') {
                pipeline = pipeline.webp({ quality: config.quality });
            } else if (format === 'avif') {
                pipeline = pipeline.avif({ quality: config.quality }); 
            }
            
            await pipeline.toFile(outputPath);
        }
        
        baseData.sources[type][format] = `/images/${fileName}/${outputFilename}`;
      }
    }

    photoData.push(baseData);
    console.log(`Processed: ${file}`);
  }

  fs.writeFileSync(DATA_FILE, JSON.stringify(photoData, null, 2));
  console.log(`Done! saved metadata to ${DATA_FILE}`);
}

processImages();
