import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, 
  Download, 
  RefreshCw, 
  Plus, 
  Eye, 
  Calendar,
  TrendingUp,
  Database,
  Settings
} from "lucide-react";

interface CrawledOffer {
  id?: string;
  title: string;
  description: string;
  bank: string;
  card_type: string;
  discount: string;
  validity: string;
  merchant: string;
  category: string;
  image: string;
  terms: string[];
  source: string;
  crawled_at: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export default function Admin() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: crawledOffers, isLoading } = useQuery<CrawledOffer[]>({
    queryKey: ["/api/admin/crawled-offers"],
  });

  const { data: stats } = useQuery<{
    total_offers: number;
    approved_offers: number;
    pending_offers: number;
    sources: Record<string, number>;
  }>({
    queryKey: ["/api/admin/stats"],
  });

  const uploadCrawlerDataMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest("POST", "/api/admin/upload-crawler-data", formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawled-offers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Success!",
        description: "Crawler data uploaded successfully",
      });
      setSelectedFile(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload crawler data",
        variant: "destructive",
      });
    },
  });

  const runCrawlerMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/run-crawler", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawled-offers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Crawler Started!",
        description: "The crawler is running. Check back in a few minutes.",
      });
    },
  });

  const approveOfferMutation = useMutation({
    mutationFn: async ({ offerId, action }: { offerId: string; action: 'approve' | 'reject' }) => {
      return apiRequest("POST", `/api/admin/offers/${offerId}/${action}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawled-offers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Success!",
        description: "Offer status updated",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/json") {
      setSelectedFile(file);
    } else {
      toast({
        title: "Invalid file",
        description: "Please select a JSON file",
        variant: "destructive",
      });
    }
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    
    const formData = new FormData();
    formData.append("crawler_data", selectedFile);
    uploadCrawlerDataMutation.mutate(formData);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-yellow-100 text-yellow-700';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            BADAoffer Admin Dashboard
          </h1>
          <p className="text-gray-600">
            Manage crawled offers and monitor system performance
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Database className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Offers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.total_offers || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.approved_offers || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.pending_offers || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Settings className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Sources</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Object.keys(stats?.sources || {}).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="crawler" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="crawler">Crawler Management</TabsTrigger>
            <TabsTrigger value="offers">Offer Review</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="crawler" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Crawler Operations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* File Upload Section */}
                <div className="border border-dashed border-gray-300 rounded-lg p-6">
                  <div className="text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="mt-4">
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <span className="mt-2 block text-sm font-medium text-gray-900">
                          Upload Crawler Data (JSON)
                        </span>
                        <Input
                          id="file-upload"
                          type="file"
                          accept=".json"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                      {selectedFile && (
                        <p className="mt-2 text-sm text-gray-500">
                          Selected: {selectedFile.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <Button 
                    onClick={handleUpload}
                    disabled={!selectedFile || uploadCrawlerDataMutation.isPending}
                    className="flex-1"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Data
                  </Button>
                  
                  <Button 
                    onClick={() => runCrawlerMutation.mutate()}
                    disabled={runCrawlerMutation.isPending}
                    variant="outline"
                    className="flex-1"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Run Crawler Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="offers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Crawled Offers Review</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="border rounded-lg p-4 animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : crawledOffers && crawledOffers.length > 0 ? (
                  <div className="space-y-4">
                    {crawledOffers.map((offer, index) => (
                      <div key={index} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{offer.title}</h3>
                            <p className="text-sm text-gray-600 mt-1">{offer.description}</p>
                          </div>
                          <Badge className={getStatusColor(offer.status || 'pending')}>
                            {offer.status || 'pending'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                          <div>
                            <span className="text-gray-500">Bank:</span>
                            <p className="font-medium">{offer.bank}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Discount:</span>
                            <p className="font-medium">{offer.discount}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Merchant:</span>
                            <p className="font-medium">{offer.merchant}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Source:</span>
                            <p className="font-medium">{offer.source}</p>
                          </div>
                        </div>

                        {(!offer.status || offer.status === 'pending') && (
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() => approveOfferMutation.mutate({ 
                                offerId: index.toString(), 
                                action: 'approve' 
                              })}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => approveOfferMutation.mutate({ 
                                offerId: index.toString(), 
                                action: 'reject' 
                              })}
                              className="border-red-300 text-red-600 hover:bg-red-50"
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Database className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No crawled offers</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Run the crawler or upload data to see offers here.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Source Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.sources && Object.keys(stats.sources).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(stats.sources).map(([source, count]) => (
                      <div key={source} className="flex justify-between items-center">
                        <span className="capitalize font-medium">{source}</span>
                        <span className="text-2xl font-bold text-blue-600">{count}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No data available</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}