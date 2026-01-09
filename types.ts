export interface Review {
  date: string;
  reviewer: string;
  rating: number;
  text: string;
  sourceDate: Date; // Parsed date object
}

export interface QuarterData {
  id: string; // e.g., "Q1 2024"
  label: string;
  year: number;
  quarter: number; // 1-4
  reviewCount: number;
  averageRating: number;
}

export interface AnalysisResult {
  trends: string[];
  opportunities: string[];
  wins: string[];
  executiveSummary: string[];
  seoImpact: string; 
  quotes: {
    category: string;
    text: string;
    author: string;
  }[];
  emailContent: {
    feedbackHighlights: string; // Gentle summary of feedback
    opportunities: string; // Optimistic forward looking statement
  };
}

export interface AppData {
  clientName: string;
  year: number;
  quarter: number; // 1-4
  reviews: Review[]; // All YTD reviews
  quarterlyReviews: Review[]; // Just the target quarter
  metrics: {
    allTimeTotal: number; // Total reviews in the CSV (All history)
    ytdTotal: number;
    ytdAvg: number;
    currentQuarterTotal: number;
    currentQuarterAvg: number;
    distribution: { name: string; value: number }[]; // 1-5 stars
    quarterlyTrend: QuarterData[];
    reviewsToImprove: number; // Count of 5-star reviews needed
  };
  topReviews: Review[]; // Top 3 best reviews
  analysis: AnalysisResult | null;
}

export interface ManualOverrides {
  clientName: string;
  quarter: string; // "Q1"
  year: string;
  reviewsToImproveOverride?: number;
}