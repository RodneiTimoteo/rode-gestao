import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import type { IconName } from "@/components/ui/icon";

type Props = { title: string; description: string; eyebrow?: string; icon: IconName; emptyTitle: string; emptyDescription: string };
export function FeaturePage(props: Props) {
  return <div><PageHeader eyebrow={props.eyebrow ?? "Operação"} title={props.title} description={props.description} /><EmptyState icon={props.icon} title={props.emptyTitle} description={props.emptyDescription} /></div>;
}
