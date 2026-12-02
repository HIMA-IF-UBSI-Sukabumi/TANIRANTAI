interface SectionPlaceholderProps {
    title: string;
    description: string;
    badge?: string;
}

export default function SectionPlaceholder({
    title,
    description,
    badge,
}: SectionPlaceholderProps) {
    return (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                        {title}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">{description}</p>
                </div>
                {badge && (
                    <span className="inline-flex items-center rounded-md bg-[#F0FDF4] border border-[#DCFCE7] px-2.5 py-1 text-xs font-medium text-[#15803D] shrink-0">
                        {badge}
                    </span>
                )}
            </div>
        </div>
    );
}
