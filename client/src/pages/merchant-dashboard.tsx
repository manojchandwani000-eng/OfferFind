import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Store, 
  Plus, 
  Edit, 
  MapPin, 
  Users, 
  TrendingUp, 
  Bell, 
  Settings,
  Eye,
  BarChart3,
  Calendar,
  CreditCard,
  Target
} from "lucide-react";

interface MerchantOffer {
  id: string;
  title: string;
  description: string;
  discountValue: string;
  validUntil: string;
  isActive: boolean;
  views: number;
  redemptions: number;
}

interface MerchantLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  isActive: boolean;
  nearbyUsers: number;
}

export default function MerchantDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  // Mock data - in real app, fetch from API
  const merchantInfo = {
    businessName: "Pizza Palace",
    category: "Food",
    totalOffers: 12,
    activeOffers: 8,
    totalLocations: 3,
    monthlyViews: 1524,
    monthlyRedemptions: 89,
  };

  const { data: offers = [] } = useQuery<MerchantOffer[]>({
    queryKey: ['/api/merchant/offers'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          title: "20% OFF Pizza Combo",
          description: "Get 20% off on any large pizza combo with HDFC Credit Card",
          discountValue: "20% OFF",
          validUntil: "2025-02-28",
          isActive: true,
          views: 156,
          redemptions: 12,
        },
        {
          id: "2",
          title: "Buy 1 Get 1 Margherita",
          description: "Buy one Margherita pizza and get another free",
          discountValue: "Buy 1 Get 1",
          validUntil: "2025-01-31",
          isActive: true,
          views: 234,
          redemptions: 18,
        },
        {
          id: "3",
          title: "Free Delivery on Orders Above ₹500",
          description: "No delivery charges on orders above ₹500",
          discountValue: "Free Delivery",
          validUntil: "2025-03-15",
          isActive: false,
          views: 89,
          redemptions: 5,
        },
      ];
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: locations = [] } = useQuery<MerchantLocation[]>({
    queryKey: ['/api/merchant/locations'],
    queryFn: async () => {
      // Mock data
      return [
        {
          id: "1",
          name: "Pizza Palace Bandra",
          address: "Shop 15, Linking Road, Bandra West, Mumbai",
          city: "Mumbai",
          isActive: true,
          nearbyUsers: 23,
        },
        {
          id: "2",
          name: "Pizza Palace Andheri",
          address: "Chakala Industrial Estate, Andheri East, Mumbai",
          city: "Mumbai",
          isActive: true,
          nearbyUsers: 18,
        },
        {
          id: "3",
          name: "Pizza Palace Lower Parel",
          address: "Phoenix Mills, Lower Parel, Mumbai",
          city: "Mumbai",
          isActive: false,
          nearbyUsers: 31,
        },
      ];
    },
    staleTime: 5 * 60 * 1000,
  });

  const toggleOfferMutation = useMutation({
    mutationFn: async ({ offerId, isActive }: { offerId: string; isActive: boolean }) => {
      const response = await fetch(`/api/merchant/offers/${offerId}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update offer');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/merchant/offers'] });
      toast({
        title: "Offer Updated",
        description: "Offer status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Unable to update offer status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleLocationMutation = useMutation({
    mutationFn: async ({ locationId, isActive }: { locationId: string; isActive: boolean }) => {
      const response = await fetch(`/api/merchant/locations/${locationId}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update location');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/merchant/locations'] });
      toast({
        title: "Location Updated",
        description: "Location status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed", 
        description: "Unable to update location status. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg mr-4">
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{merchantInfo.businessName}</h1>
                <p className="text-sm text-gray-500">Merchant Dashboard • {merchantInfo.category}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </Button>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="offers">Offers</TabsTrigger>
            <TabsTrigger value="locations">Locations</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Offers</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{merchantInfo.activeOffers}</div>
                  <p className="text-xs text-muted-foreground">
                    +2 from last month
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Locations</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{merchantInfo.totalLocations}</div>
                  <p className="text-xs text-muted-foreground">
                    All active
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Views</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{merchantInfo.monthlyViews.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    +12% from last month
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Redemptions</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{merchantInfo.monthlyRedemptions}</div>
                  <p className="text-xs text-muted-foreground">
                    +8% from last month
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Offer Performance</CardTitle>
                  <CardDescription>Top performing offers this month</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {offers.slice(0, 3).map((offer) => (
                      <div key={offer.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{offer.title}</p>
                          <p className="text-sm text-gray-500">{offer.views} views • {offer.redemptions} redemptions</p>
                        </div>
                        <Badge variant={offer.isActive ? "default" : "secondary"}>
                          {offer.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Location Activity</CardTitle>
                  <CardDescription>Users near your locations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {locations.map((location) => (
                      <div key={location.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{location.name}</p>
                          <p className="text-sm text-gray-500">{location.city}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{location.nearbyUsers} users</p>
                          <p className="text-sm text-gray-500">nearby now</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Offers Tab */}
          <TabsContent value="offers" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Manage Offers</h2>
              <Button className="bg-gradient-to-r from-green-500 to-blue-600">
                <Plus className="h-4 w-4 mr-2" />
                Create New Offer
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {offers.map((offer) => (
                <Card key={offer.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{offer.title}</CardTitle>
                        <Badge variant={offer.isActive ? "default" : "secondary"} className="mt-2">
                          {offer.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">{offer.discountValue}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">{offer.description}</p>
                    
                    <div className="flex justify-between text-sm text-gray-500 mb-4">
                      <span>Valid until: {offer.validUntil}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="text-center">
                        <p className="text-lg font-bold">{offer.views}</p>
                        <p className="text-xs text-gray-500">Views</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold">{offer.redemptions}</p>
                        <p className="text-xs text-gray-500">Redemptions</p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => toggleOfferMutation.mutate({ 
                          offerId: offer.id, 
                          isActive: !offer.isActive 
                        })}
                        disabled={toggleOfferMutation.isPending}
                      >
                        {offer.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Locations Tab */}
          <TabsContent value="locations" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Manage Locations</h2>
              <Button className="bg-gradient-to-r from-green-500 to-blue-600">
                <Plus className="h-4 w-4 mr-2" />
                Add New Location
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {locations.map((location) => (
                <Card key={location.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{location.name}</CardTitle>
                        <Badge variant={location.isActive ? "default" : "secondary"} className="mt-2">
                          {location.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-blue-600">{location.nearbyUsers}</p>
                        <p className="text-xs text-gray-500">users nearby</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-start mb-4">
                      <MapPin className="h-4 w-4 text-gray-400 mt-1 mr-2" />
                      <div>
                        <p className="text-sm">{location.address}</p>
                        <p className="text-sm text-gray-500">{location.city}</p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => toggleLocationMutation.mutate({ 
                          locationId: location.id, 
                          isActive: !location.isActive 
                        })}
                        disabled={toggleLocationMutation.isPending}
                      >
                        {location.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <MapPin className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <h2 className="text-2xl font-bold">Analytics & Insights</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Performance Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>Total Impressions</span>
                      <span className="font-bold">4,823</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Click-through Rate</span>
                      <span className="font-bold">3.2%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Conversion Rate</span>
                      <span className="font-bold">1.8%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Revenue Generated</span>
                      <span className="font-bold">₹12,450</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Customer Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span>New Customers</span>
                      <span className="font-bold">156</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Returning Customers</span>
                      <span className="font-bold">89</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Avg. Order Value</span>
                      <span className="font-bold">₹485</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Customer Satisfaction</span>
                      <span className="font-bold">4.6/5</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Monthly Trends
                </CardTitle>
                <CardDescription>Performance over the last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Analytics charts would be displayed here</p>
                  <p className="text-sm">Integration with charting library needed</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}