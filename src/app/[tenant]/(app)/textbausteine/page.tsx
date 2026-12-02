import { requireUser } from "@/lib/session";
import { WHATSAPP_TEMPLATES } from "@/lib/whatsapp-templates";
import { TextTemplateCard } from "@/components/text-template-card";

export const metadata={title:"Textbausteine"};

export default async function TextbausteinePage(){
  await requireUser();
  return <div className="paula-page"><div className="paula-page-heading"><span className="paula-kicker">VERTRIEB · WHATSAPP</span><h1>Textbausteine</h1><p>Deine Google-Ads-Nachrichten – direkt zum Kopieren und Versenden.</p></div><div className="grid gap-4 lg:grid-cols-2">{WHATSAPP_TEMPLATES.map(t=><TextTemplateCard key={t.id} {...t}/>)}</div></div>;
}
