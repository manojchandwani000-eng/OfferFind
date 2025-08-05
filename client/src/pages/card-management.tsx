import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Plus, Trash2, CheckCircle, AlertCircle } from "lucide-react";
import type { Bank, UserCard } from "@shared/schema";

const addCardSchema = z.object({
  bankId: z.string().min(1, "Please select a bank"),
  cardType: z.enum(["Credit Card", "Debit Card"], {
    required_error: "Please select card type"
  }),
  cardNumber: z.string().optional()
});

type AddCardForm = z.infer<typeof addCardSchema>;

interface MatchedOffer {
  offer: any;
  matchingCards: UserCard[];
  compatibility: "perfect" | "compatible";
  distance?: number;
}

export default function CardManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedUserId] = useState("02aa24ff-22a3-426d-bc6f-855ec415432b"); // Demo user from seeded data

  const form = useForm<AddCardForm>({
    resolver: zodResolver(addCardSchema),
    defaultValues: {
      bankId: "",
      cardType: "Credit Card",
      cardNumber: ""
    }
  });

  // Fetch user's cards
  const { data: userCards = [], isLoading: isLoadingCards } = useQuery({
    queryKey: ["/api/users", selectedUserId, "cards"]
  });

  // Fetch banks for dropdown
  const { data: banks = [] } = useQuery({
    queryKey: ["/api/banks"]
  });

  // Fetch matched offers for user's cards
  const { data: matchedOffers, isLoading: isLoadingOffers } = useQuery({
    queryKey: ["/api/users", selectedUserId, "matched-offers"],
    queryFn: async () => {
      return await apiRequest(`/api/users/${selectedUserId}/matched-offers`, {
        method: "POST",
        body: {}
      });
    },
    enabled: userCards.length > 0
  });

  // Add card mutation
  const addCardMutation = useMutation({
    mutationFn: async (data: AddCardForm) => {
      const cardData = {
        ...data,
        cardNumber: data.cardNumber ? `****-****-****-${data.cardNumber.slice(-4)}` : null
      };
      return apiRequest(`/api/users/${selectedUserId}/cards`, {
        method: "POST",
        body: cardData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", selectedUserId, "cards"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", selectedUserId, "matched-offers"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Card added successfully",
        description: "Your card has been saved and we'll show you personalized offers!",
      });
    },
    onError: () => {
      toast({
        title: "Failed to add card",
        description: "Please try again later.",
        variant: "destructive"
      });
    }
  });

  // Remove card mutation
  const removeCardMutation = useMutation({
    mutationFn: async (cardId: string) => {
      return apiRequest(`/api/users/${selectedUserId}/cards/${cardId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", selectedUserId, "cards"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", selectedUserId, "matched-offers"] });
      toast({
        title: "Card removed",
        description: "Your card has been removed from the list.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to remove card",
        description: "Please try again later.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: AddCardForm) => {
    addCardMutation.mutate(data);
  };

  const getBankName = (bankId: string) => {
    const bank = banks.find((b: Bank) => b.id === bankId);
    return bank?.name || "Unknown Bank";
  };

  const getCardTypeIcon = (cardType: string) => {
    return cardType === "Credit Card" ? "💳" : "🏦";
  };

  const getCompatibilityBadge = (compatibility: string) => {
    if (compatibility === "perfect") {
      return (
        <div className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs">
          <CheckCircle className="w-3 h-3" />
          Perfect Match
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1 text-orange-600 bg-orange-50 px-2 py-1 rounded-full text-xs">
        <AlertCircle className="w-3 h-3" />
        Compatible
      </div>
    );
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">Card Management</h1>
          <p className="text-muted-foreground">
            Add your cards to get personalized bank offers automatically
          </p>
        </div>

        {/* Cards Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Your Cards ({userCards.length})
              </CardTitle>
              <CardDescription>
                Manage your credit and debit cards for personalized offers
              </CardDescription>
            </div>
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Add Card
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Card</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="bankId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bank</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select your bank" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {banks.map((bank: Bank) => (
                                <SelectItem key={bank.id} value={bank.id}>
                                  {bank.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="cardType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Card Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Credit Card">Credit Card</SelectItem>
                              <SelectItem value="Debit Card">Debit Card</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="cardNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last 4 Digits (Optional)</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="1234"
                              maxLength={4}
                              type="text"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex justify-end gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsAddDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={addCardMutation.isPending}
                      >
                        {addCardMutation.isPending ? "Adding..." : "Add Card"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          
          <CardContent>
            {isLoadingCards ? (
              <div className="text-center py-8">Loading your cards...</div>
            ) : userCards.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <CreditCard className="w-12 h-12 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No cards added yet</p>
                <p className="text-sm text-muted-foreground">Add your first card to get personalized offers</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {userCards.map((card: UserCard) => (
                  <div 
                    key={card.id} 
                    className="border rounded-lg p-4 bg-gradient-to-r from-blue-50 to-indigo-50 relative"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{getCardTypeIcon(card.cardType)}</span>
                          <div>
                            <p className="font-medium">{getBankName(card.bankId)}</p>
                            <p className="text-sm text-muted-foreground">{card.cardType}</p>
                          </div>
                        </div>
                        {card.cardNumber && (
                          <p className="text-xs text-muted-foreground font-mono">
                            {card.cardNumber}
                          </p>
                        )}
                      </div>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeCardMutation.mutate(card.id)}
                        disabled={removeCardMutation.isPending}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Matched Offers Section */}
        {userCards.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Personalized Offers</CardTitle>
              <CardDescription>
                Offers that match your cards for maximum savings
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              {isLoadingOffers ? (
                <div className="text-center py-8">Finding personalized offers...</div>
              ) : !matchedOffers?.matched_offers?.length ? (
                <div className="text-center py-8 space-y-2">
                  <div className="w-12 h-12 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
                    💎
                  </div>
                  <p className="text-muted-foreground">No matching offers available</p>
                  <p className="text-sm text-muted-foreground">Check back later for new deals</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Found {matchedOffers.total_matches} offers for your {matchedOffers.user_cards_count} cards
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {matchedOffers.matched_offers.map((match: MatchedOffer, index: number) => (
                      <div 
                        key={index}
                        className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h3 className="font-medium">{match.offer.title}</h3>
                            <p className="text-sm text-muted-foreground">{match.offer.description}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-lg font-bold text-green-600">
                                {match.offer.discountValue}
                              </span>
                              {match.distance && (
                                <span className="text-xs text-muted-foreground">
                                  • {Math.round(match.distance * 1000)}m away
                                </span>
                              )}
                            </div>
                          </div>
                          {getCompatibilityBadge(match.compatibility)}
                        </div>
                        
                        <div className="pt-2 border-t">
                          <p className="text-xs text-muted-foreground">
                            Compatible with {match.matchingCards.length} of your cards:
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {match.matchingCards.map((card: UserCard) => (
                              <span 
                                key={card.id}
                                className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded"
                              >
                                {getBankName(card.bankId)} {card.cardType}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}