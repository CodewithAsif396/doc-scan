from fpdf import FPDF
from PIL import Image
import os
import uuid
from typing import List


def images_to_pdf(image_paths: List[str], output_dir: str = "processed") -> str:
    """Convert a list of image paths to a PDF file."""
    pdf = FPDF()
    pdf.set_auto_page_break(False)

    for img_path in image_paths:
        if not os.path.exists(img_path):
            continue

        with Image.open(img_path) as img:
            img_w, img_h = img.size
            # Convert to RGB if needed
            if img.mode != "RGB":
                img = img.convert("RGB")
                img.save(img_path)

        # A4 dimensions in mm
        a4_w, a4_h = 210, 297
        aspect = img_h / img_w

        if aspect > (a4_h / a4_w):
            display_h = a4_h - 20
            display_w = display_h / aspect
        else:
            display_w = a4_w - 20
            display_h = display_w * aspect

        x = (a4_w - display_w) / 2
        y = (a4_h - display_h) / 2

        pdf.add_page()
        pdf.image(img_path, x=x, y=y, w=display_w, h=display_h)

    output_filename = f"{uuid.uuid4()}.pdf"
    output_path = os.path.join(output_dir, output_filename)
    pdf.output(output_path)
    return output_path


def single_image_to_pdf(image_path: str, output_dir: str = "processed") -> str:
    return images_to_pdf([image_path], output_dir)
