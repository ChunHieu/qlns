import java.io.File;
import java.util.Arrays;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.PDPageContentStream;

public class GenerateSamplePdf {
  public static void main(String[] args) throws Exception {
    String out = args[0];
    List<String> lines = Arrays.asList(
      "HO SO NHAN VIEN MAU",
      "Du lieu gia lap de kiem thu tinh nang AI preview",
      "",
      "Ho va ten: Tran Quoc Bao",
      "Ngay sinh: 02/11/1996",
      "Gioi tinh: Nam",
      "Noi sinh: Thanh pho Ho Chi Minh",
      "Dia chi: 45 Le Loi, Quan 1, TP HCM",
      "So CCCD: 079096654321",
      "Ngay cap: 10/01/2021",
      "Noi cap: Cuc Canh sat QLHC ve TTXH",
      "So dien thoai: 0912345678",
      "Email: bao.tran@example.com",
      "Dan toc: Kinh",
      "Quoc tich: Viet Nam",
      "Ton giao: Khong",
      "Trinh do: Dai hoc",
      "Bang cap: Ky su",
      "Chuyen mon: Cong nghe thong tin",
      "Phong ban: Phong Cong nghe thong tin",
      "Chuc vu: Ky su phan mem",
      "",
      "Tai lieu mau phuc vu kiem thu, khong chua thong tin that."
    );
    try (PDDocument doc = new PDDocument()) {
      PDPage page = new PDPage(PDRectangle.A4);
      doc.addPage(page);
      try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
        cs.beginText();
        cs.setFont(PDType1Font.HELVETICA_BOLD, 18);
        cs.newLineAtOffset(50, 780);
        cs.showText(lines.get(0));
        cs.newLineAtOffset(0, -24);
        cs.setFont(PDType1Font.HELVETICA, 11);
        cs.showText(lines.get(1));
        cs.newLineAtOffset(0, -32);
        cs.setFont(PDType1Font.HELVETICA, 12);
        for (int i = 3; i < lines.size(); i++) {
          cs.showText(lines.get(i));
          cs.newLineAtOffset(0, -22);
        }
        cs.endText();
      }
      doc.save(new File(out));
    }
  }
}
