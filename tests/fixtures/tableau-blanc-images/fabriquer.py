# Fabrique les fichiers FICTIFS du banc des images du tableau blanc (aucune vraie classe, aucune vraie copie).
import io, sys
from PIL import Image, ImageDraw
from pypdf import PdfReader, PdfWriter
out = sys.argv[1]

def photo(nom, l, h, fond, texte):
    im = Image.new('RGB', (l, h), fond)
    d = ImageDraw.Draw(im)
    for i in range(0, l, 80): d.line([(i, 0), (i, h)], fill=(255, 255, 255), width=2)
    d.rectangle([l*0.2, h*0.3, l*0.8, h*0.7], outline=(20, 20, 20), width=6)
    d.text((l*0.25, h*0.45), texte, fill=(20, 20, 20))
    im.save(out + '/' + nom, quality=80)

photo('photo-paysage.jpg', 1200, 800, (120, 170, 200), 'Photo fictive A')
photo('photo-portrait.jpg', 600, 900, (200, 160, 120), 'Photo fictive B')
Image.new('RGB', (300, 200), (90, 160, 110)).save(out + '/photo-petite.png')

def pdf(pages):
    objs = []
    def add(s): objs.append(s); return len(objs)
    cat = add(None); pgs = add(None)
    font = add(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    kids = []
    for (texte, rot) in pages:
        lignes = b'BT /F1 28 Tf 72 720 Td (' + texte.encode('latin-1') + b') Tj ET\n'
        for i in range(12):
            lignes += ('BT /F1 11 Tf 72 %d Td (Ligne %d du texte fictif : le renard brun saute par-dessus le chien.) Tj ET\n' % (680 - i*18, i+1)).encode('latin-1')
        lignes += b'72 400 300 120 re S\n'
        c = add(b'<< /Length %d >>\nstream\n' % len(lignes) + lignes + b'endstream')
        p = add(('<< /Type /Page /Parent %d 0 R /MediaBox [0 0 612 792] /Rotate %d /Contents %d 0 R /Resources << /Font << /F1 %d 0 R >> >> >>' % (pgs, rot, c, font)).encode())
        kids.append(p)
    objs[cat-1] = ('<< /Type /Catalog /Pages %d 0 R >>' % pgs).encode()
    objs[pgs-1] = ('<< /Type /Pages /Count %d /Kids [%s] >>' % (len(kids), ' '.join('%d 0 R' % k for k in kids))).encode()
    b = io.BytesIO(); b.write(b'%PDF-1.4\n'); offs = []
    for i, o in enumerate(objs):
        offs.append(b.tell()); b.write(('%d 0 obj\n' % (i+1)).encode() + o + b'\nendobj\n')
    x = b.tell()
    b.write(('xref\n0 %d\n0000000000 65535 f \n' % (len(objs)+1)).encode())
    for o in offs: b.write(('%010d 00000 n \n' % o).encode())
    b.write(('trailer\n<< /Size %d /Root %d 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs)+1, cat, x)).encode())
    return b.getvalue()

d = pdf([('Page 1 du document fictif', 0), ('Page 2 du document fictif', 0), ('Page 3, tournee', 90)])
open(out + '/document-trois-pages.pdf', 'wb').write(d)
w = PdfWriter(); 
for p in PdfReader(io.BytesIO(pdf([('Document protege', 0)]))).pages: w.add_page(p)
w.encrypt(user_password='fictif', owner_password='fictif2', algorithm='RC4-128')
w.write(out + '/document-protege.pdf')
open(out + '/faux.jpg', 'wb').write(b'Ceci est un texte fictif, pas une image.\n')
