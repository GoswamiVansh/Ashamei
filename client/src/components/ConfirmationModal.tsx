import { AlertCircle, Loader2 } from "lucide-react";

export const ConfirmationModalVariant = {
  danger: "danger",
  warning: "warning",
  info: "info",
} as const;

export type ConfirmationModalVariant =
  (typeof ConfirmationModalVariant)[keyof typeof ConfirmationModalVariant];

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmationModalVariant;
  isLoading?: boolean;
}

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = ConfirmationModalVariant.danger,
  isLoading = false,
}: ConfirmationModalProps) => {
  if (!isOpen) return null;

  const getVariantStyles = () => {
    switch (variant) {
      case ConfirmationModalVariant.danger:
        return {
          iconBg: "bg-red-100 text-red-600",
          button: "bg-red-600 hover:bg-red-700",
        };
      case ConfirmationModalVariant.warning:
        return {
          iconBg: "bg-amber-100 text-amber-600",
          button: "bg-amber-600 hover:bg-amber-700",
        };
      case ConfirmationModalVariant.info:
        return {
          iconBg: "bg-orange-500 text-white",
          button: "bg-orange-500 hover:bg-orange-600",
        };
      default:
        return {
          iconBg: "bg-orange-500 text-white",
          button: "bg-orange-500 hover:bg-orange-600",
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl max-w-md w-full p-6 transform transition-all scale-100">
        <div className="flex flex-col items-center gap-4">
          <div className={`p-3 rounded-full flex-shrink-0 ${styles.iconBg}`}>
            <AlertCircle size={28} />
          </div>
          <div className="flex-1 flex flex-col items-center text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed w-[90%]">
              {description}
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-gray-200 pt-4">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-70 ${styles.button}`}
          >
            {isLoading && <Loader2 size={16} className="animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
