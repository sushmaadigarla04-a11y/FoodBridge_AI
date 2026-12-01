import os
from PIL import Image, ImageDraw

public_dir = 'd:/FoodBridgeAI/client/public'
os.makedirs(public_dir, exist_ok=True)

# 1. Create flat SVG mark: a food box / plate with a route line in primary green #2d6a4f
svg_content = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="96" fill="#2d6a4f" />
  <!-- Plate / Food container -->
  <circle cx="256" cy="230" r="130" fill="none" stroke="#faf8f5" stroke-width="24" />
  <circle cx="256" cy="230" r="80" fill="none" stroke="#faf8f5" stroke-width="16" stroke-dasharray="16 12" />
  <!-- Route line / Bridge -->
  <path d="M 120 400 L 220 330 L 300 370 L 400 310" fill="none" stroke="#f6b96d" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />
  <!-- Waypoint dots -->
  <circle cx="120" cy="400" r="16" fill="#f6b96d" />
  <circle cx="220" cy="330" r="14" fill="#faf8f5" />
  <circle cx="300" cy="370" r="14" fill="#faf8f5" />
  <circle cx="400" cy="310" r="18" fill="#f6b96d" />
</svg>'''

with open(os.path.join(public_dir, 'favicon.svg'), 'w', encoding='utf-8') as f:
    f.write(svg_content)

def create_icon(size):
    img = Image.new('RGBA', (size, size), (45, 106, 79, 255))
    draw = ImageDraw.Draw(img)
    scale = size / 512.0
    
    # Outer circle
    cx, cy, r = 256 * scale, 230 * scale, 130 * scale
    w = max(2, int(24 * scale))
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(250, 248, 245, 255), width=w)
    
    # Inner circle
    r2 = 80 * scale
    w2 = max(1, int(16 * scale))
    draw.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=(250, 248, 245, 255), width=w2)
    
    # Route line
    points = [
        (120 * scale, 400 * scale),
        (220 * scale, 330 * scale),
        (300 * scale, 370 * scale),
        (400 * scale, 310 * scale)
    ]
    draw.line(points, fill=(246, 185, 109, 255), width=max(2, int(24 * scale)), joint='curve')
    
    # Waypoint dots
    r_dot = max(3, int(16 * scale))
    for pt in [points[0], points[3]]:
        draw.ellipse([pt[0]-r_dot, pt[1]-r_dot, pt[0]+r_dot, pt[1]+r_dot], fill=(246, 185, 109, 255))
    for pt in [points[1], points[2]]:
        r_inner = max(2, int(14 * scale))
        draw.ellipse([pt[0]-r_inner, pt[1]-r_inner, pt[0]+r_inner, pt[1]+r_inner], fill=(250, 248, 245, 255))
        
    return img

# Generate images
img_512 = create_icon(512)
img_512.save(os.path.join(public_dir, 'icon-512.png'), 'PNG')

img_192 = create_icon(192)
img_192.save(os.path.join(public_dir, 'icon-192.png'), 'PNG')

img_180 = create_icon(180)
img_180.save(os.path.join(public_dir, 'apple-touch-icon.png'), 'PNG')

img_32 = create_icon(32)
img_32.save(os.path.join(public_dir, 'favicon-32x32.png'), 'PNG')

img_16 = create_icon(16)
img_16.save(os.path.join(public_dir, 'favicon-16x16.png'), 'PNG')

# Favicon.ico with multiple sizes
img_32.save(os.path.join(public_dir, 'favicon.ico'), format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])

print('Icons generated successfully!')
