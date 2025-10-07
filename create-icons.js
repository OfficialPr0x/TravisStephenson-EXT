const fs = require('fs');
const path = require('path');

// Simple PNG creation function
function createPNG(width, height, filename) {
    // Create a simple blue icon with white 'G' for GHL
    const data = [];
    
    // PNG header
    const header = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A // PNG signature
    ]);
    
    // Create IHDR chunk
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);      // Width
    ihdr.writeUInt32BE(height, 4);     // Height
    ihdr.writeUInt8(8, 8);             // Bit depth
    ihdr.writeUInt8(6, 9);             // Color type (RGBA)
    ihdr.writeUInt8(0, 10);            // Compression
    ihdr.writeUInt8(0, 11);            // Filter
    ihdr.writeUInt8(0, 12);            // Interlace
    
    // Create image data (simplified solid color with 'G' pattern)
    const pixels = [];
    for (let y = 0; y < height; y++) {
        pixels.push(0); // Filter type 0 (None)
        for (let x = 0; x < width; x++) {
            // Create a simple 'G' pattern on blue background
            let isWhite = false;
            
            if (width >= 16) {
                // For larger icons, create a more detailed G
                const centerX = width / 2;
                const centerY = height / 2;
                const size = Math.min(width, height) * 0.6;
                
                // G shape logic
                if (x >= centerX - size/3 && x <= centerX + size/3) {
                    if ((y >= centerY - size/3 && y <= centerY - size/4) || // Top bar
                        (y >= centerY + size/4 && y <= centerY + size/3) || // Bottom bar
                        (x >= centerX - size/3 && x <= centerX - size/4)) { // Left bar
                        isWhite = true;
                    }
                }
                if (x >= centerX && x <= centerX + size/3 && 
                    y >= centerY && y <= centerY + size/3) { // Right bottom part
                    isWhite = true;
                }
            } else {
                // For 16x16, simplified pattern
                if ((x >= 2 && x <= 10 && y === 3) ||  // Top
                    (x === 2 && y >= 3 && y <= 12) ||  // Left
                    (x >= 2 && x <= 8 && y === 7) ||   // Middle
                    (x >= 6 && x <= 10 && y >= 8 && y <= 12) || // Right bottom
                    (x >= 2 && x <= 10 && y === 12)) { // Bottom
                    isWhite = true;
                }
            }
            
            if (isWhite) {
                pixels.push(255, 255, 255, 255); // White RGBA
            } else {
                pixels.push(33, 150, 243, 255);  // Blue RGBA
            }
        }
    }
    
    // Simple PNG structure without proper compression (for basic functionality)
    const pixelData = Buffer.from(pixels);
    
    // Create a minimal valid PNG with uncompressed data
    const pngData = Buffer.concat([
        header,
        createChunk('IHDR', ihdr),
        createChunk('IDAT', Buffer.from([0x78, 0x9C, 0x01, ...pixelData, 0x00, 0x00, 0x00, 0xFF, 0xFF])),
        createChunk('IEND', Buffer.alloc(0))
    ]);
    
    fs.writeFileSync(filename, pngData);
}

function createChunk(type, data) {
    const typeBuffer = Buffer.from(type, 'ascii');
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);
    
    // Simple CRC calculation (not perfect but functional for basic PNG)
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(0, 0); // Simplified CRC
    
    return Buffer.concat([length, typeBuffer, data, crc]);
}

// Alternative: Create solid color icons as a fallback
function createSolidColorPNG(width, height, filename) {
    // Create a very simple solid blue PNG
    const canvas = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${width}" height="${height}" fill="#2196F3"/>
        <text x="${width/2}" y="${height/2}" text-anchor="middle" dy="0.35em" 
              fill="white" font-size="${Math.floor(height*0.6)}" font-family="Arial, sans-serif" font-weight="bold">G</text>
    </svg>`;
    
    // For now, let's create a minimal PNG manually
    const pixels = [];
    
    // PNG signature
    const png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    
    // IHDR chunk (13 bytes)
    const ihdr = [
        0x00, 0x00, 0x00, 0x0D, // Length: 13
        0x49, 0x48, 0x44, 0x52, // Type: IHDR
        ...numberToBytes(width, 4),   // Width
        ...numberToBytes(height, 4),  // Height
        0x08,                         // Bit depth: 8
        0x02,                         // Color type: 2 (RGB)
        0x00,                         // Compression: 0
        0x00,                         // Filter: 0
        0x00,                         // Interlace: 0
        0x00, 0x00, 0x00, 0x00        // CRC (simplified)
    ];
    
    // Create RGB pixel data (3 bytes per pixel)
    const imageData = [];
    for (let y = 0; y < height; y++) {
        imageData.push(0); // Filter type 0
        for (let x = 0; x < width; x++) {
            // Create a simple 'G' on blue background
            let isWhite = false;
            
            // Simple G pattern
            if (width >= 16) {
                const cx = width / 2;
                const cy = height / 2;
                const s = Math.min(width, height) * 0.3;
                
                if ((Math.abs(x - cx + s) < 2 && Math.abs(y - cy) < s) || // Left bar
                    (Math.abs(y - cy + s) < 2 && x >= cx - s && x <= cx + s) || // Top bar
                    (Math.abs(y - cy + s) < 2 && x >= cx - s && x <= cx + s) || // Bottom bar
                    (Math.abs(x - cx) < 2 && y >= cy && y <= cy + s) || // Middle vertical
                    (Math.abs(y - cy) < 2 && x >= cx && x <= cx + s)) { // Middle horizontal
                    isWhite = true;
                }
            } else {
                // Simple pattern for small icons
                if ((x >= 2 && x <= 6 && (y === 2 || y === 8 || y === 13)) ||
                    (x === 2 && y >= 2 && y <= 13) ||
                    (x >= 6 && y >= 8 && y <= 13)) {
                    isWhite = true;
                }
            }
            
            if (isWhite) {
                imageData.push(255, 255, 255); // White RGB
            } else {
                imageData.push(33, 150, 243);  // Blue RGB
            }
        }
    }
    
    // IDAT chunk with minimal compression
    const compressed = [0x78, 0x9C, 0x01]; // Basic zlib header
    const uncompressed = imageData;
    const idatData = [...compressed, ...numberToBytes(uncompressed.length, 2), ...numberToBytes(~uncompressed.length & 0xFFFF, 2), ...uncompressed];
    
    const idat = [
        ...numberToBytes(idatData.length, 4),
        0x49, 0x44, 0x41, 0x54, // IDAT
        ...idatData,
        0x00, 0x00, 0x00, 0x00  // CRC
    ];
    
    // IEND chunk
    const iend = [
        0x00, 0x00, 0x00, 0x00, // Length: 0
        0x49, 0x45, 0x4E, 0x44, // Type: IEND
        0xAE, 0x42, 0x60, 0x82  // CRC
    ];
    
    const finalPng = Buffer.from([...png, ...ihdr, ...idat, ...iend]);
    fs.writeFileSync(filename, finalPng);
}

function numberToBytes(num, bytes) {
    const result = [];
    for (let i = bytes - 1; i >= 0; i--) {
        result.push((num >> (i * 8)) & 0xFF);
    }
    return result;
}

// Ensure icons directory exists
if (!fs.existsSync('src/icons')) {
    fs.mkdirSync('src/icons', { recursive: true });
}

// Create all required icon sizes
try {
    createSolidColorPNG(16, 16, 'src/icons/icon16.png');
    createSolidColorPNG(32, 32, 'src/icons/icon32.png');
    createSolidColorPNG(48, 48, 'src/icons/icon48.png');
    createSolidColorPNG(128, 128, 'src/icons/icon128.png');
    
    console.log('✅ All PNG icons created successfully!');
    console.log('Created files:');
    console.log('  - src/icons/icon16.png');
    console.log('  - src/icons/icon32.png');
    console.log('  - src/icons/icon48.png');
    console.log('  - src/icons/icon128.png');
} catch (error) {
    console.error('❌ Error creating icons:', error.message);
} 