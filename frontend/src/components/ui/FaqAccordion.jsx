import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Card } from './Primitives';

export function FaqAccordion({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <Card key={item.q} className="overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#6D4AFF]/30"
            >
              <span className="text-sm sm:text-base font-semibold text-[#111827]">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#6D4AFF]' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 pt-1 text-sm text-[#64748B] leading-relaxed border-t border-[#E5E7EB]/70 bg-[#F8FAFC]/40">
                {item.a}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
