
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  ChevronLeft, 
  ChevronRight, 
  Users, 
  Shield, 
  Megaphone, 
  Newspaper, 
  Calendar, 
  CreditCard, 
  Server, 
  CheckCircle,
  Layout,
  Lock,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const slides = [
  {
    title: "Silver Lake Portal",
    subtitle: "A Private Digital Hub for Silver Lake Residents",
    icon: Layout,
    content: [
      "Exclusive community platform for residents.",
      "Focused on communication, connectivity, and neighborhood safety.",
      "Modernizing neighborhood administration.",
    ],
  },
  {
    title: "Resident Directory",
    subtitle: "Connected & Searchable",
    icon: Users,
    content: [
      "Private household listings.",
      "Searchable by name or address",
      "Household grouping logic (multiple residents per address).",
      "Manual member support for those without internet access.",
    ],
  },
  {
    title: "Neighborhood Alerts",
    subtitle: "Timely & Verified Information",
    icon: Megaphone,
    content: [
      "The ability to create alerts for lost pets, suspicious activity, or announcements.",
      "Admin review process ensures accuracy and prevents spam.",
      "Instant reach: Automated email notifications and push notifications to all residents.",
      "Reliable delivery via Resend integration.",
    ],
  },
  {
    title: "Communication & News",
    subtitle: "Staying Informed",
    icon: Newspaper,
    content: [
      "Digital Newsletter Archive: Access PDF newsletters anytime.",
      "Events Calendar: Shared view of events, meetings, and lake treatment days.",
      "Rules & Tips: Centralized location for community guidelines.",
      "Legacy Document Archive: Secure 'File Cabinet' for legacy information and documents.",
    ],
  },
  {
    title: "Security: Privacy by Design",
    subtitle: "Resident Data Protection",
    icon: Lock,
    content: [
      "Mandatory Admin Approval: No guest can see data without verification.",
      "Firebase Authentication: Industry-standard login security (Google/Email).",
      "Server-Side Rules: Data access is locked down at the database level.",
      "Zero Public Access: The directory is completely invisible to search engines.",
    ],
  },
  {
    title: "Admin Control Panel",
    subtitle: "Simplified Management",
    icon: Shield,
    content: [
      "Efficient approval workflow for new residents and alerts.",
      "Easy management of newsletters, events, and community rules.",
      "Directory Spreadsheet Download: Latest contact information can be downloaded for printing.",
      "Complete User Deletion: Securely syncing directory with authentication.",
    ],
  },
  {
    title: "Technology Stack",
    subtitle: "Scalable & Reliable",
    icon: Server,
    content: [
      "Powered by Google Cloud (Firebase) for 99.9% availability.",
      "Resend Integration for professional, reliable email delivery.",
      "Next.js Frontend: Fast, mobile-responsive, and accessible.",
      "Autobooks Integration: Secure, external payment handling for dues.",
    ],
  },
  {
    title: "Community Benefits",
    subtitle: "The Road Ahead",
    icon: CheckCircle,
    content: [
      "Reducing reliance on social media platforms.",
      "Faster response times for alerts.",
      "Reduction in potential paper media costs.",
      "Fostering a stronger, more engaged sense of community.",
    ],
  },
];

export default function PresentationPage() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) setCurrentSlide(currentSlide + 1);
  };

  const prevSlide = () => {
    if (currentSlide > 0) setCurrentSlide(currentSlide - 1);
  };

  const slide = slides[currentSlide];
  const Icon = slide.icon;

  return (
    <div className="flex flex-col flex-1 h-full max-w-5xl mx-auto py-10 px-4">
      <div className="flex items-center justify-between mb-8">
        <Button variant="ghost" asChild>
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Admin
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          {slides.map((_, i) => (
            <div 
              key={i} 
              className={`h-2 w-2 rounded-full transition-colors ${i === currentSlide ? 'bg-primary' : 'bg-muted'}`} 
            />
          ))}
        </div>
        <Badge variant="secondary">
          Slide {currentSlide + 1} of {slides.length}
        </Badge>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <Card className="w-full shadow-2xl border-primary/20 bg-card overflow-hidden">
          <div className="absolute top-0 left-0 w-1 bg-primary h-full" />
          <CardHeader className="pb-8 pt-12 text-center">
            <div className="mx-auto bg-primary/10 p-4 rounded-full w-fit mb-6">
              <Icon className="h-12 w-12 text-primary" />
            </div>
            <CardTitle className="text-4xl md:text-5xl font-bold font-headline tracking-tight text-primary">
              {slide.title}
            </CardTitle>
            <CardDescription className="text-xl mt-4 italic">
              {slide.subtitle}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-12 pb-16">
            <div className="space-y-6 max-w-2xl mx-auto">
              {slide.content.map((point, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    {point}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between mt-12 px-2">
        <Button 
          variant="outline" 
          size="lg" 
          onClick={prevSlide} 
          disabled={currentSlide === 0}
          className="w-32"
        >
          <ChevronLeft className="mr-2 h-5 w-5" />
          Previous
        </Button>
        <div className="hidden md:block text-sm text-muted-foreground">
          Use the arrows to navigate through the Board Proposal
        </div>
        <Button 
          size="lg" 
          onClick={nextSlide} 
          disabled={currentSlide === slides.length - 1}
          className="w-32"
        >
          Next
          <ChevronRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
