import { ChevronLeft, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { renderLabel } from "@/shared/lib/schema-utils";

import { EmptyState, HackerPage, PageHeader, Panel } from "../components/HackerUI";
import { fetchFAQ } from "./api";
import type { FAQ } from "./types";

export default function FAQPage() {
  const navigate = useNavigate();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const res = await fetchFAQ(controller.signal);
      if (controller.signal.aborted) return;
      if (res.status === 200 && res.data) {
        setFaqs(
          [...res.data.faqs].sort((a, b) => a.display_order - b.display_order),
        );
      }
      setLoading(false);
    };
    load();
    return () => controller.abort();
  }, []);

  return (
    <HackerPage>
      <button
        type="button"
        onClick={() => navigate("/app")}
        className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-[#2A1715]/60 transition-colors hover:text-[#6B0000]"
      >
        <ChevronLeft className="size-4" strokeWidth={2} />
        Home
      </button>
      <PageHeader
        eyebrow="Help"
        title="FAQ"
        subtitle="Answers to common questions about the event."
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      ) : faqs.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="size-5" strokeWidth={1.75} />}
          title="No questions yet"
          body="Check back soon."
        />
      ) : (
        <Panel className="px-5 md:px-6">
          <Accordion type="single" collapsible>
            {faqs.map((faq, n) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className={n === faqs.length - 1 ? "border-b-0" : "border-[#EFEBE5]"}
              >
                <AccordionTrigger className="py-5 text-left text-[15px] font-semibold text-[#2A1715] hover:no-underline md:text-base">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-[15px] leading-relaxed whitespace-pre-line text-[#2A1715]/65">
                  {renderLabel(faq.answer)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Panel>
      )}
    </HackerPage>
  );
}
