-- Create product_images table
CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id);

-- Enable RLS
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- Create policy for public read
CREATE POLICY "Allow public read" ON product_images
  FOR SELECT USING (true);

-- Reuse each laptop's thumbnail only when the gallery is empty.
INSERT INTO product_images (product_id, url, display_order)
SELECT p.id, p.thumbnail_url, 0
FROM products p JOIN categories c ON c.id = p.category_id
WHERE c.slug IN ('study', 'office', 'design', 'gaming')
  AND NULLIF(p.thumbnail_url, '') IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id);
