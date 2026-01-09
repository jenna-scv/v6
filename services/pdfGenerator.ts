import jsPDF from 'jspdf';
import { AppData, Review } from '../types';

// --- BRINDLE BRANDING ---
const COLORS = {
  DARK: '#1f313b',     // Dark Slate (Primary Backgrounds/Headers)
  ORANGE: '#e57a3a',   // Brand Orange (Accents/Call to Actions)
  MUTED: '#89a6aa',    // Muted Blue/Green (Secondary/Graphics)
  LIGHT: '#f0efef',    // Off White (Page Backgrounds/Boxes)
  TEXT: '#424143',     // Dark Grey (Body Text)
  WHITE: '#FFFFFF'
};

const PAGE = {
  WIDTH: 215.9,  // US Letter Width (mm)
  HEIGHT: 279.4, // US Letter Height (mm)
  MARGIN: 18,    // Editorial margins
  CONTENT_WIDTH: 179.9
};

// --- LAYOUT ENGINE ---
// Tracks vertical cursor position to prevent overflow
class LayoutManager {
  doc: jsPDF;
  cursorY: number;

  constructor(doc: jsPDF) {
    this.doc = doc;
    this.cursorY = PAGE.MARGIN;
  }

  // Move cursor down
  move(amount: number) {
    this.cursorY += amount;
  }

  // Reset cursor for new page (below header)
  resetForNewPage() {
    this.cursorY = PAGE.MARGIN + 25; 
  }

  // Check if we need a new page based on height of next element
  checkPageBreak(neededHeight: number) {
    // 20mm buffer for footer
    if (this.cursorY + neededHeight > PAGE.HEIGHT - 20) {
      this.doc.addPage();
      Draw.header(this.doc);
      Draw.footer(this.doc, this.doc.getNumberOfPages());
      this.resetForNewPage();
      return true;
    }
    return false;
  }
}

class Draw {
  // Standard Header
  static header(doc: jsPDF) {
    // White bar
    doc.setFillColor(COLORS.WHITE);
    doc.rect(0, 0, PAGE.WIDTH, 25, 'F');
    
    // Logo Text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(COLORS.DARK);
    doc.text("BRINDLE", PAGE.MARGIN, 16);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(COLORS.ORANGE);
    doc.text("DIGITAL", PAGE.MARGIN + 29, 16); // Manually spaced

    // Orange Accent Line
    doc.setDrawColor(COLORS.ORANGE);
    doc.setLineWidth(0.5);
    doc.line(PAGE.MARGIN, 22, PAGE.WIDTH - PAGE.MARGIN, 22);
  }

  // Standard Footer
  static footer(doc: jsPDF, pageNum: number) {
    const y = PAGE.HEIGHT - 12;
    
    // Thin grey line
    doc.setDrawColor(COLORS.LIGHT);
    doc.setLineWidth(0.5);
    doc.line(PAGE.MARGIN, y - 5, PAGE.WIDTH - PAGE.MARGIN, y - 5);

    // Footer Text - Used Dark Grey for Contrast (instead of Muted)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(COLORS.TEXT); 
    doc.text("Quarterly Reputation Review", PAGE.MARGIN, y);
    doc.text(String(pageNum), PAGE.WIDTH - PAGE.MARGIN, y, { align: 'right' });
  }

  // Section Heading
  static sectionTitle(doc: jsPDF, layout: LayoutManager, text: string) {
    layout.checkPageBreak(15);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(COLORS.DARK);
    doc.text(text.toUpperCase(), PAGE.MARGIN, layout.cursorY);
    
    // Small underline
    doc.setFillColor(COLORS.ORANGE);
    doc.rect(PAGE.MARGIN, layout.cursorY + 2, 20, 1, 'F');
    
    layout.move(12);
  }

  // Renders a review box
  static reviewBox(doc: jsPDF, layout: LayoutManager, review: Review) {
      const boxWidth = PAGE.CONTENT_WIDTH;
      const padding = 6;
      const fontSize = 9;
      const lineHeight = 4.5;
      
      // Calculate height
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize);
      
      const textLines = doc.splitTextToSize(`"${review.text}"`, boxWidth - (padding * 2));
      const textHeight = textLines.length * lineHeight;
      const totalHeight = padding + 6 + textHeight + 6 + padding; // Top, Stars, Text, Reviewer, Bottom

      layout.checkPageBreak(totalHeight + 5);

      // Draw Box
      doc.setFillColor(COLORS.LIGHT);
      doc.roundedRect(PAGE.MARGIN, layout.cursorY, boxWidth, totalHeight, 1, 1, 'F');

      // Stars
      doc.setTextColor(COLORS.ORANGE);
      doc.setFontSize(10);
      doc.text("★ ★ ★ ★ ★", PAGE.MARGIN + padding, layout.cursorY + padding + 3);

      // Text
      doc.setTextColor(COLORS.TEXT);
      doc.setFontSize(fontSize);
      doc.setFont("helvetica", "italic");
      let ty = layout.cursorY + padding + 9;
      textLines.forEach((line: string) => {
          doc.text(line, PAGE.MARGIN + padding, ty);
          ty += lineHeight;
      });

      // Reviewer
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(COLORS.DARK);
      doc.text(`— ${review.reviewer} (${review.date})`, PAGE.MARGIN + padding, ty + 2);

      layout.move(totalHeight + 4);
  }

  // Renders a box that grows with text content
  static dynamicBox(doc: jsPDF, layout: LayoutManager, title: string, content: string | string[], options: {
    bgColor: string,
    textColor: string,
    titleColor: string,
    accentColor?: string
  }) {
    const boxWidth = PAGE.CONTENT_WIDTH;
    const padding = 8;
    const titleSize = 11;
    const contentSize = 10;
    const lineHeight = 5;

    // 1. Calculate Content Height BEFORE drawing
    doc.setFontSize(contentSize);
    doc.setFont("helvetica", "normal");
    
    let lines: string[] = [];
    if (Array.isArray(content)) {
      content.forEach(item => {
        // Bullet points
        const itemLines = doc.splitTextToSize(`•  ${item}`, boxWidth - (padding * 2));
        lines = lines.concat(itemLines);
      });
    } else {
      // Single paragraph
      lines = doc.splitTextToSize(content, boxWidth - (padding * 2));
    }

    const contentHeight = lines.length * lineHeight;
    // Total Height = PaddingTop + Title + Spacer + Content + PaddingBottom
    const boxHeight = padding + titleSize + 4 + contentHeight + padding;

    // 2. Check Break
    layout.checkPageBreak(boxHeight + 5);

    // 3. Draw Background
    doc.setFillColor(options.bgColor);
    // Rounded corners
    doc.roundedRect(PAGE.MARGIN, layout.cursorY, boxWidth, boxHeight, 1, 1, 'F');

    // Optional Left Accent Bar
    if (options.accentColor) {
        doc.setFillColor(options.accentColor);
        doc.rect(PAGE.MARGIN, layout.cursorY, 2, boxHeight, 'F');
    }

    // 4. Draw Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(titleSize);
    doc.setTextColor(options.titleColor);
    doc.text(title, PAGE.MARGIN + padding + (options.accentColor ? 2 : 0), layout.cursorY + padding + 3);

    // 5. Draw Content
    doc.setFont("helvetica", "normal");
    doc.setFontSize(contentSize);
    doc.setTextColor(options.textColor);
    
    let textY = layout.cursorY + padding + titleSize + 6;
    lines.forEach(line => {
      doc.text(line, PAGE.MARGIN + padding + (options.accentColor ? 2 : 0), textY);
      textY += lineHeight;
    });

    layout.move(boxHeight + 8); // Move cursor past box
  }
}

export const generatePDF = async (data: AppData, chartsImage?: string) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter'
  });

  const layout = new LayoutManager(doc);

  // ==========================================
  // PAGE 1: COVER
  // ==========================================
  doc.setFillColor(COLORS.DARK); // #1f313b
  doc.rect(0, 0, PAGE.WIDTH, PAGE.HEIGHT, 'F');

  // Modern Geometric Accents
  doc.setFillColor(COLORS.MUTED); // #89a6aa
  doc.rect(0, 0, PAGE.WIDTH, 15, 'F'); // Top bar
  
  doc.setFillColor(COLORS.ORANGE); // #e57a3a
  doc.circle(PAGE.WIDTH - 20, 40, 10, 'F'); // Accent dot
  
  // Center Content
  let cy = 90;

  // LOGO
  doc.setTextColor(COLORS.WHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(42);
  doc.text("BRINDLE", PAGE.MARGIN, cy);
  
  doc.setTextColor(COLORS.ORANGE);
  doc.setFont("helvetica", "normal");
  doc.text("DIGITAL", PAGE.MARGIN + 68, cy); 

  cy += 15;
  // White line
  doc.setDrawColor(COLORS.WHITE);
  doc.setLineWidth(0.5);
  doc.line(PAGE.MARGIN, cy, PAGE.WIDTH - PAGE.MARGIN, cy);

  cy += 40;
  
  // Report Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(COLORS.WHITE);
  doc.text("QUARTERLY REVIEW AUDIT", PAGE.MARGIN, cy);
  
  cy += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  // ADA Fix: Changed from MUTED (#89a6aa) to LIGHT (#f0efef) or WHITE on DARK background for better contrast
  doc.setTextColor(COLORS.LIGHT);
  doc.text(`PREPARED FOR ${data.clientName.toUpperCase()}`, PAGE.MARGIN, cy);

  cy += 80;
  // Bottom info
  doc.setFontSize(12);
  doc.setTextColor(COLORS.LIGHT);
  doc.text(`Q${data.quarter} ${data.year}`, PAGE.MARGIN, cy);


  // ==========================================
  // PAGE 2: EXECUTIVE SUMMARY & SEO
  // ==========================================
  doc.addPage();
  Draw.header(doc);
  Draw.footer(doc, 2);
  layout.resetForNewPage();

  Draw.sectionTitle(doc, layout, "Performance Snapshot");

  // Metrics Grid (3 boxes in a row)
  const metricBoxW = (PAGE.CONTENT_WIDTH - 6) / 3; // 3mm gap
  const metricBoxH = 30;
  const mY = layout.cursorY;

  const drawMetric = (x: number, label: string, val: string, sub: string) => {
    doc.setFillColor(COLORS.LIGHT);
    doc.roundedRect(x, mY, metricBoxW, metricBoxH, 1, 1, 'F');
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(COLORS.DARK);
    doc.text(val, x + (metricBoxW/2), mY + 14, { align: 'center' });
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(COLORS.TEXT); // ADA Fix: Darker text for small labels
    doc.text(label.toUpperCase(), x + (metricBoxW/2), mY + 22, { align: 'center' });
  };

  drawMetric(PAGE.MARGIN, "Total Reviews (Q" + data.quarter + ")", data.metrics.currentQuarterTotal.toString(), "");
  drawMetric(PAGE.MARGIN + metricBoxW + 3, "Average Rating", data.metrics.currentQuarterAvg.toFixed(2), "");
  drawMetric(PAGE.MARGIN + (metricBoxW + 3)*2, "YTD Volume", data.metrics.ytdTotal.toString(), "");

  layout.move(metricBoxH + 15);

  // Executive Summary
  if (data.analysis?.executiveSummary) {
    Draw.dynamicBox(
      doc, 
      layout, 
      "Executive Summary", 
      data.analysis.executiveSummary, 
      { bgColor: COLORS.LIGHT, textColor: COLORS.TEXT, titleColor: COLORS.DARK, accentColor: COLORS.ORANGE }
    );
  }

  // SEO Impact
  if (data.analysis?.seoImpact) {
    Draw.dynamicBox(
      doc, 
      layout, 
      "Local SEO Impact", 
      data.analysis.seoImpact, 
      { bgColor: COLORS.DARK, textColor: COLORS.LIGHT, titleColor: COLORS.ORANGE }
    );
  }


  // ==========================================
  // PAGE 3: DETAILED ANALYSIS
  // ==========================================
  doc.addPage();
  Draw.header(doc);
  Draw.footer(doc, 3);
  layout.resetForNewPage();

  Draw.sectionTitle(doc, layout, "Qualitative Analysis");

  if (data.analysis?.wins) {
    Draw.dynamicBox(
      doc, 
      layout, 
      "What Went Right", 
      data.analysis.wins, 
      { bgColor: COLORS.LIGHT, textColor: COLORS.TEXT, titleColor: COLORS.DARK, accentColor: COLORS.MUTED }
    );
  }

  if (data.analysis?.trends) {
    Draw.dynamicBox(
      doc, 
      layout, 
      "Areas for Improvement", 
      data.analysis.trends, 
      { bgColor: COLORS.LIGHT, textColor: COLORS.TEXT, titleColor: COLORS.ORANGE, accentColor: COLORS.ORANGE }
    );
  }

  // Top Reviews Section (New)
  if (data.topReviews && data.topReviews.length > 0) {
      layout.checkPageBreak(20);
      Draw.sectionTitle(doc, layout, "Customer Voices (Top Highlights)");
      
      data.topReviews.forEach(r => {
          Draw.reviewBox(doc, layout, r);
      });
  }

  // ==========================================
  // PAGE 4: VISUALS
  // ==========================================
  doc.addPage();
  Draw.header(doc);
  Draw.footer(doc, 4);
  layout.resetForNewPage();

  Draw.sectionTitle(doc, layout, "YTD Visual Performance");

  if (chartsImage) {
    const imgProps = doc.getImageProperties(chartsImage);
    const imgH = (imgProps.height * PAGE.CONTENT_WIDTH) / imgProps.width;
    
    // Check if Image fits
    if (layout.cursorY + imgH > PAGE.HEIGHT - 20) {
        // Option 1: Scale down if it's just a bit too large
        // Option 2: New Page if we aren't already at top (we are at top)
        // Option 3: Scale to fit remaining space
        const remainingH = PAGE.HEIGHT - 25 - layout.cursorY;
        doc.addImage(chartsImage, 'PNG', PAGE.MARGIN, layout.cursorY, PAGE.CONTENT_WIDTH, remainingH);
        layout.move(remainingH + 5);
    } else {
        doc.addImage(chartsImage, 'PNG', PAGE.MARGIN, layout.cursorY, PAGE.CONTENT_WIDTH, imgH);
        layout.move(imgH + 15);
    }
  }

  // Goal Box
  Draw.dynamicBox(
      doc, 
      layout, 
      "Quarterly Goal", 
      `To increase your YTD rating by +0.1, you need approximately ${data.metrics.reviewsToImprove} new 5-star reviews.`, 
      { bgColor: COLORS.DARK, textColor: COLORS.WHITE, titleColor: COLORS.ORANGE }
  );
  
  if (data.analysis?.opportunities) {
    // Moved Action Plan here if it fits, or layout manager will handle page break
    layout.checkPageBreak(20);
    Draw.sectionTitle(doc, layout, "Action Plan");
    Draw.dynamicBox(
      doc, 
      layout, 
      "Operational Recommendations", 
      data.analysis.opportunities, 
      { bgColor: COLORS.LIGHT, textColor: COLORS.TEXT, titleColor: COLORS.DARK }
    );
  }


  // ==========================================
  // PAGE 5: RESOURCES
  // ==========================================
  doc.addPage();
  Draw.header(doc);
  Draw.footer(doc, 5);
  layout.resetForNewPage();

  Draw.sectionTitle(doc, layout, "Tools & Resources");

  const drawResource = (title: string, desc: string, cta: string, link: string, isPremium: boolean, price?: string) => {
      layout.checkPageBreak(50);
      
      const boxH = 55;
      const boxY = layout.cursorY;

      if (isPremium) {
        doc.setFillColor(COLORS.DARK);
        doc.roundedRect(PAGE.MARGIN, boxY, PAGE.CONTENT_WIDTH, boxH, 1, 1, 'F');
        
        doc.setTextColor(COLORS.ORANGE);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("PREMIUM SERVICE", PAGE.MARGIN + 8, boxY + 10);
        
        doc.setTextColor(COLORS.WHITE);
        doc.setFontSize(14);
        doc.text(title, PAGE.MARGIN + 8, boxY + 20);
        
        doc.setTextColor(COLORS.LIGHT); 
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        // Description + Price
        let finalDesc = desc;
        if (price) finalDesc += `\n\nCost: ${price}`;
        
        doc.text(doc.splitTextToSize(finalDesc, PAGE.CONTENT_WIDTH - 16), PAGE.MARGIN + 8, boxY + 28);
        
        doc.setTextColor(COLORS.ORANGE);
        doc.setFont("helvetica", "bold");
        doc.text(cta, PAGE.MARGIN + 8, boxY + 48);

      } else {
        doc.setDrawColor(COLORS.LIGHT);
        doc.setFillColor(COLORS.WHITE);
        doc.roundedRect(PAGE.MARGIN, boxY, PAGE.CONTENT_WIDTH, boxH, 1, 1, 'FD');
        
        // Left orange strip
        doc.setFillColor(COLORS.ORANGE);
        doc.rect(PAGE.MARGIN, boxY, 2, boxH, 'F');
        
        doc.setTextColor(COLORS.ORANGE);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("FREE RESOURCE", PAGE.MARGIN + 8, boxY + 10);

        doc.setTextColor(COLORS.DARK);
        doc.setFontSize(14);
        doc.text(title, PAGE.MARGIN + 8, boxY + 20);
        
        doc.setTextColor(COLORS.TEXT);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(doc.splitTextToSize(desc, PAGE.CONTENT_WIDTH - 16), PAGE.MARGIN + 8, boxY + 28);
        
        doc.setTextColor(COLORS.DARK); // Link color
        doc.setFont("helvetica", "bold");
        doc.textWithLink(cta, PAGE.MARGIN + 8, boxY + 48, { url: link });
      }

      layout.move(boxH + 10);
  };

  drawResource(
      "Brindle Apartment Review Guide", 
      "The ultimate guide to managing your property's reputation, handling negative feedback, and generating more 5-star reviews.",
      "Download PDF >",
      "https://brindledigital.com/wp-content/uploads/2025/11/10_25_Brindle_ApartmentReviewResourceGuide_8.5x11-2.pdf",
      false
  );

  drawResource(
      "Review Generation QR Cards",
      "Custom branded QR code cards for your leasing desk. Proven to increase review volume by 30% in the first month.",
      "Email your dedicated account manager for more information >",
      "",
      true,
      "$125 one-time cost"
  );

  doc.save(`${data.clientName}_Q${data.quarter}_Audit.pdf`);
};