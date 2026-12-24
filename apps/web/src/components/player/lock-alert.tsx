export function LockAlert({ message }: { message: string }) {
  return (
    <div role="status" className="mx-3 mb-2 rounded-[10px] bg-christmas-tint px-3.5 py-2.5 text-sm font-medium text-christmas-dark">
      {message}
    </div>
  );
}
