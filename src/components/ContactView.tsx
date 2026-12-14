import { ExternalLink, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SiteContent } from '../types.ts';

interface ContactViewProps {
  siteContent: SiteContent;
}

export function ContactView({ siteContent }: ContactViewProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState<'General' | 'Wholesale' | 'Corporate Gifting'>('General');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, inquiryType, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Could not send message.' });
      } else {
        setStatusMsg({
          type: 'ok',
          text: 'Your inquiry has been received by our Turbat team. We will respond via phone or WhatsApp shortly.',
        });
        setName('');
        setPhone('');
        setEmail('');
        setMessage('');
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while sending inquiry.' });
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${siteContent.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Assalam-o-Alaikum Turbat Harvest, I would like to place an order or ask about bulk pricing.'
  )}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#665B52] mb-1.5">
          Direct Support · Turbat, Balochistan
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512]">
          Contact & Wholesale Inquiries
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#5C4D42]">
          Reach our packing facility in Turbat for household orders, retail wholesale cartons, or custom corporate gifting.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Direct Channels & Location Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#1C1512]">
              Reach Us Directly
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#1E5631] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#1C1512]">Phone</p>
                  <p className="text-[#5C4D42] font-mono tabular-nums">{siteContent.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-[#1E5631] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#1C1512]">WhatsApp Ordering</p>
                  <p className="text-[#5C4D42] font-mono tabular-nums mb-1.5">{siteContent.whatsapp}</p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg transition-colors"
                  >
                    <span>Message on WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#1E5631] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#1C1512]">Email</p>
                  <p className="text-[#5C4D42]">{siteContent.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1E5631] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-[#1C1512]">Business Address</p>
                  <p className="text-[#5C4D42] leading-relaxed">{siteContent.businessAddress}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Location & Delivery Coverage Card */}
          <div className="bg-[#F3F0EB] border border-[#E5DFD5] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#1C1512]">
                Turbat Dispatch Center
              </h3>
              <span className="font-mono text-xs text-[#665B52] tabular-nums">
                26.0081° N, 63.0383° E
              </span>
            </div>
            <p className="text-xs text-[#5C4D42] leading-relaxed">
              Phase 1 same-day delivery across Turbat and District Kech. Phase 2 express courier coverage to Gwadar, Panjgur, Quetta, Karachi, Islamabad, and Lahore.
            </p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Turbat,Balochistan,Pakistan"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E5631] hover:underline"
            >
              <span>Open Turbat Location in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Right: Contact & Bulk Inquiry Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-2xl font-semibold text-[#1C1512]">
              Send an Inquiry
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-name" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Full Name or Business
                </label>
                <input
                  id="inq-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tariq Mahmood"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              <div>
                <label htmlFor="inq-phone" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Mobile / WhatsApp Number
                </label>
                <input
                  id="inq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-email" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Email Address (Optional)
                </label>
                <input
                  id="inq-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.pk"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              <div>
                <label htmlFor="inq-type" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Inquiry Type
                </label>
                <select
                  id="inq-type"
                  value={inquiryType}
                  onChange={(e) =>
                    setInquiryType(e.target.value as 'General' | 'Wholesale' | 'Corporate Gifting')
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                >
                  <option value="General">General Customer Support</option>
                  <option value="Wholesale">Wholesale & Bulk Order</option>
                  <option value="Corporate Gifting">Corporate & Gift Boxes</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="inq-msg" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                Message & Quantity Requirements
              </label>
              <textarea
                id="inq-msg"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us the varieties, pack weights, or city you are ordering for..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            {statusMsg && (
              <p
                className={`text-xs px-3.5 py-2.5 rounded-lg ${
                  statusMsg.type === 'ok'
                    ? 'bg-[#1E5631]/10 text-[#1E5631]'
                    : 'bg-[#9F2D20]/10 text-[#9F2D20]'
                }`}
              >
                {statusMsg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] disabled:bg-[#9BA89E] rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Inquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
