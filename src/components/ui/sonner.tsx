import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-slate-900 group-[.toaster]:text-slate-50 group-[.toaster]:border group-[.toaster]:border-slate-700 group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-slate-300",
          actionButton: "group-[.toast]:bg-teal-500 group-[.toast]:text-slate-950",
          cancelButton: "group-[.toast]:bg-slate-800 group-[.toast]:text-slate-200",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
