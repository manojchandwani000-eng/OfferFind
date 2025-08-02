import { type Bank } from "@shared/schema";
import { Button } from "@/components/ui/button";

interface BankFilterProps {
  banks: Bank[];
  selectedBank: string;
  onBankSelect: (bankId: string) => void;
}

export default function BankFilter({ banks, selectedBank, onBankSelect }: BankFilterProps) {
  return (
    <div className="px-4 pb-4">
      <h2 className="font-semibold text-gray-800 mb-3">Filter by Bank</h2>
      <div className="flex space-x-2 overflow-x-auto pb-2">
        <Button
          variant={selectedBank === "" ? "default" : "outline"}
          size="sm"
          className={`flex-shrink-0 rounded-full text-sm font-medium ${
            selectedBank === "" 
              ? "bg-[hsl(var(--trust-blue))] text-white hover:bg-[hsl(var(--trust-blue))]/90" 
              : "bg-gray-100 text-gray-700 border hover:bg-gray-50"
          }`}
          onClick={() => onBankSelect("")}
        >
          All Banks
        </Button>
        {banks.map((bank) => (
          <Button
            key={bank.id}
            variant={selectedBank === bank.id ? "default" : "outline"}
            size="sm"
            className={`flex-shrink-0 rounded-full text-sm font-medium ${
              selectedBank === bank.id 
                ? "bg-[hsl(var(--trust-blue))] text-white hover:bg-[hsl(var(--trust-blue))]/90" 
                : "bg-gray-100 text-gray-700 border hover:bg-gray-50"
            }`}
            onClick={() => onBankSelect(selectedBank === bank.id ? "" : bank.id)}
          >
            {bank.name}
          </Button>
        ))}
      </div>
    </div>
  );
}
