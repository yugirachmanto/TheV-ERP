import zipfile
import xml.etree.ElementTree as ET
import sys

def read_docx(path):
    try:
        with zipfile.ZipFile(path) as docx:
            content = docx.read('word/document.xml')
        tree = ET.fromstring(content)
        ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        paragraphs = []
        for p in tree.iter(f'{{{ns["w"]}}}p'):
            texts = [node.text for node in p.iter(f'{{{ns["w"]}}}t') if node.text]
            if texts:
                paragraphs.append("".join(texts))
        return "\n".join(paragraphs)
    except Exception as e:
        return str(e)

if __name__ == "__main__":
    if len(sys.argv) > 1:
        text = read_docx(sys.argv[1])
        with open("features_extracted.md", "w", encoding="utf-8") as f:
            f.write(text)
        print("Successfully extracted to features_extracted.md")
    else:
        print("Please provide the docx file path")
