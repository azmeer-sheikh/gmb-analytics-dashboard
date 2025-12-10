import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Users,
  Plus,
  Trash2,
  Building,
  Hash,
  Target,
  Save,
  X,
  ArrowLeft,
  Settings,
  Upload,
  RefreshCw,
  Edit2,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import * as api from '../services/database-api';
import type { Client, GlobalKeyword, Competitor } from '../types/database';
import ExcelImport from '../components/ExcelImport';

export default function AdminPanel() {
  const [clients, setClients] = useState<Client[]>([]);
  const [globalKeywords, setGlobalKeywords] = useState<GlobalKeyword[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [showClientForm, setShowClientForm] = useState(false);
  const [showKeywordForm, setShowKeywordForm] = useState(false);
  const [showCompetitorForm, setShowCompetitorForm] = useState(false);

  // Edit mode state
  const [editingKeywordId, setEditingKeywordId] = useState<string | null>(null);
  const [editingCompetitorId, setEditingCompetitorId] = useState<string | null>(null);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);

  // Client form state
  const [clientForm, setClientForm] = useState({
    businessName: '',
    websiteUrl: '',
    area: '',
    location: '',
    category: '',
    phoneNumber: '',
    selectedKeywordIds: [] as string[],
  });

  // Keyword form state
  const [keywordForm, setKeywordForm] = useState({
    keyword: '',
    category: '',
    searchVolume: 0,
    competition: 'medium',
    cpc: 0,
  });

  // Competitor form state
  const [competitorForm, setCompetitorForm] = useState({
    competitorName: '',
    area: '',
    category: '',
    clientId: '',
    selectedKeywordIds: [] as string[],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [clientsData, keywordsData, competitorsData, categoriesData] = await Promise.all([
      api.getClients(),
      api.getGlobalKeywords(),
      api.getCompetitors(),
      api.getCategories(),
    ]);
    setClients(clientsData);
    setGlobalKeywords(keywordsData);
    setCompetitors(competitorsData);
    setCategories(categoriesData);
    setLoading(false);
  };

  // Client operations
  const handleAddClient = async () => {
    setLoading(true);
    const result = await api.createClient({
      businessName: clientForm.businessName,
      area: clientForm.area,
      location: clientForm.location,
      category: clientForm.category,
      phoneNumber: clientForm.phoneNumber,
      keywordIds: clientForm.selectedKeywordIds,
      websiteUrl: clientForm.websiteUrl,
    });

    if (result.success) {
      await loadData();
      setShowClientForm(false);
      setClientForm({
        businessName: '',
        websiteUrl: '',
        area: '',
        location: '',
        category: '',
        phoneNumber: '',
        selectedKeywordIds: [],
      });
      toast.success('Client added successfully!');
    } else {
      toast.error(result.message || 'Failed to add client.');
    }
    setLoading(false);
  };

  const handleDeleteClient = async (id: string) => {
    if (!confirm('Are you sure you want to delete this client?')) return;
    setLoading(true);
    await api.deleteClient(id);
    await loadData();
    setLoading(false);
    toast.success('Client deleted successfully!');
  };

  const handleEditClient = async (client: Client) => {
    setEditingClientId(client.id);
    
    // Fetch client keywords
    const clientDetails = await api.getClient(client.id);
    const keywordIds = clientDetails?.client_keywords?.map((ck: any) => ck.keyword_id) || [];
    
    setClientForm({
      businessName: client.business_name,
      websiteUrl: client.website_url || '',
      area: client.area,
      location: client.location,
      category: client.category,
      phoneNumber: client.phone_number || '',
      selectedKeywordIds: keywordIds,
    });
    setShowClientForm(true);
  };

  const handleUpdateClient = async () => {
    if (!editingClientId) return;
    setLoading(true);
    const result = await api.updateClient(editingClientId, {
      businessName: clientForm.businessName,
      area: clientForm.area,
      location: clientForm.location,
      category: clientForm.category,
      phoneNumber: clientForm.phoneNumber,
    });

    if (result) {
      await loadData();
      setShowClientForm(false);
      setEditingClientId(null);
      setClientForm({
        businessName: '',
        websiteUrl: '',
        area: '',
        location: '',
        category: '',
        phoneNumber: '',
        selectedKeywordIds: [],
      });
      toast.success('Client updated successfully!');
    } else {
      toast.error('Failed to update client.');
    }
    setLoading(false);
  };

  const handleCancelClientEdit = () => {
    setEditingClientId(null);
    setClientForm({
      businessName: '',
      websiteUrl: '',
      area: '',
      location: '',
      category: '',
      phoneNumber: '',
      selectedKeywordIds: [],
    });
    setShowClientForm(false);
  };

  // Keyword operations
  const handleDeleteKeyword = async (id: string) => {
    if (!confirm('Are you sure you want to delete this keyword?')) return;
    setLoading(true);
    await api.deleteGlobalKeyword(id);
    await loadData();
    setLoading(false);
    toast.success('Keyword deleted successfully!');
  };

  const handleAddKeyword = async () => {
    setLoading(true);
    const result = await api.addGlobalKeyword({
      keyword: keywordForm.keyword,
      category: keywordForm.category,
      searchVolume: keywordForm.searchVolume,
      competition: keywordForm.competition,
      cpc: keywordForm.cpc,
    });

    if (result.success) {
      await loadData();
      setShowKeywordForm(false);
      setKeywordForm({
        keyword: '',
        category: '',
        searchVolume: 0,
        competition: 'medium',
        cpc: 0,
      });
      toast.success('Keyword added successfully!');
    } else {
      toast.error(result.message || 'Failed to add keyword.');
    }
    setLoading(false);
  };

  const handleEditKeyword = (kw: GlobalKeyword) => {
    setEditingKeywordId(kw.id);
    setKeywordForm({
      keyword: kw.keyword,
      category: kw.category || '',
      searchVolume: kw.search_volume,
      competition: kw.competition,
      cpc: kw.cpc,
    });
    setShowKeywordForm(true);
  };

  const handleUpdateKeyword = async () => {
    if (!editingKeywordId) return;
    setLoading(true);
    const result = await api.updateGlobalKeyword(editingKeywordId, {
      keyword: keywordForm.keyword,
      category: keywordForm.category,
      searchVolume: keywordForm.searchVolume,
      competition: keywordForm.competition,
      cpc: keywordForm.cpc,
    });

    if (result.success) {
      await loadData();
      setShowKeywordForm(false);
      setEditingKeywordId(null);
      setKeywordForm({
        keyword: '',
        category: '',
        searchVolume: 0,
        competition: 'medium',
        cpc: 0,
      });
      toast.success('Keyword updated successfully!');
    } else {
      toast.error(result.message || 'Failed to update keyword.');
    }
    setLoading(false);
  };

  const handleCancelKeywordEdit = () => {
    setEditingKeywordId(null);
    setKeywordForm({
      keyword: '',
      category: '',
      searchVolume: 0,
      competition: 'medium',
      cpc: 0,
    });
    setShowKeywordForm(false);
  };

  // Competitor operations
  const handleDeleteCompetitor = async (id: string) => {
    if (!confirm('Are you sure you want to delete this competitor?')) return;
    setLoading(true);
    await api.deleteCompetitor(id);
    await loadData();
    setLoading(false);
    toast.success('Competitor deleted successfully!');
  };

  const handleAddCompetitor = async () => {
    setLoading(true);
    const result = await api.createCompetitor({
      competitorName: competitorForm.competitorName,
      area: competitorForm.area,
      category: competitorForm.category,
      clientId: competitorForm.clientId,
      keywordIds: competitorForm.selectedKeywordIds,
    });

    if (result.success) {
      await loadData();
      setShowCompetitorForm(false);
      setCompetitorForm({
        competitorName: '',
        area: '',
        category: '',
        clientId: '',
        selectedKeywordIds: [],
      });
      toast.success('Competitor added successfully!');
    } else {
      toast.error('Failed to add competitor.');
    }
    setLoading(false);
  };

  const handleEditCompetitor = (comp: Competitor) => {
    setEditingCompetitorId(comp.id);
    const keywordIds = comp.competitor_keywords?.map((ck: any) => ck.keyword_id) || [];
    
    setCompetitorForm({
      competitorName: comp.competitor_name,
      area: comp.area,
      category: comp.category || '',
      clientId: comp.client_id || '',
      selectedKeywordIds: keywordIds,
    });
    setShowCompetitorForm(true);
  };

  const handleUpdateCompetitor = async () => {
    if (!editingCompetitorId) return;
    setLoading(true);
    const result = await api.updateCompetitor(editingCompetitorId, {
      competitorName: competitorForm.competitorName,
      area: competitorForm.area,
      category: competitorForm.category,
      keywordIds: competitorForm.selectedKeywordIds,
    });

    if (result.success) {
      await loadData();
      setShowCompetitorForm(false);
      setEditingCompetitorId(null);
      setCompetitorForm({
        competitorName: '',
        area: '',
        category: '',
        clientId: '',
        selectedKeywordIds: [],
      });
      toast.success('Competitor updated successfully!');
    } else {
      toast.error(result.message || 'Failed to update competitor.');
    }
    setLoading(false);
  };

  const handleCancelCompetitorEdit = () => {
    setEditingCompetitorId(null);
    setCompetitorForm({
      competitorName: '',
      area: '',
      category: '',
      clientId: '',
      selectedKeywordIds: [],
    });
    setShowCompetitorForm(false);
  };

  const toggleKeywordSelection = (
    keywordId: string,
    selectedIds: string[],
    setSelectedIds: (ids: string[]) => void
  ) => {
    if (selectedIds.includes(keywordId)) {
      setSelectedIds(selectedIds.filter(id => id !== keywordId));
    } else {
      setSelectedIds([...selectedIds, keywordId]);
    }
  };

  // Bulk import handlers
  const handleBulkImportClients = async (data: any[]) => {
    try {
      const result = await api.bulkImportClients(data);
      if (result.success) {
        await loadData();
        toast.success('Clients imported successfully!');
      } else {
        toast.error(result.message || 'Failed to import clients.');
      }
      return result;
    } catch (error) {
      console.error('Bulk import error:', error);
      toast.error('Failed to import data.');
      return { success: false, message: 'Failed to import data' };
    }
  };

  const handleBulkImportKeywords = async (data: any[]) => {
    try {
      const result = await api.bulkImportKeywords(data);
      if (result.success) {
        await loadData();
        toast.success('Keywords imported successfully!');
      } else {
        toast.error(result.message || 'Failed to import keywords.');
      }
      return result;
    } catch (error) {
      console.error('Bulk import error:', error);
      toast.error('Failed to import data.');
      return { success: false, message: 'Failed to import data' };
    }
  };

  const handleBulkImportCompetitors = async (data: any[]) => {
    try {
      const result = await api.bulkImportCompetitors(data);
      if (result.success) {
        await loadData();
        toast.success('Competitors imported successfully!');
      } else {
        toast.error(result.message || 'Failed to import competitors.');
      }
      return result;
    } catch (error) {
      console.error('Bulk import error:', error);
      toast.error('Failed to import data.');
      return { success: false, message: 'Failed to import data' };
    }
  };

  const handleBulkImportGlobalKeywords = async (data: any[]) => {
    try {
      const result = await api.bulkImportGlobalKeywords(data);
      if (result.success) {
        await loadData();
        toast.success('Global Keywords imported successfully!');
      } else {
        toast.error(result.message || 'Failed to import global keywords.');
      }
      return result;
    } catch (error) {
      console.error('Bulk import error:', error);
      toast.error('Failed to import data.');
      return { success: false, message: 'Failed to import data' };
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F7F9FB' }}>
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#0052CC' }}>
                <Settings className="size-6 text-white" />
              </div>
              <div>
                <h1 className="text-slate-900">Admin Panel</h1>
                <p className="text-sm text-slate-500">Manage clients, keywords, and competitors</p>
              </div>
            </div>

            <Link to="/">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="size-4" />
                Back to Main App
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <Tabs defaultValue="clients" className="space-y-6">
          <TabsList className="grid w-full max-w-3xl grid-cols-4 h-12 bg-white/80 backdrop-blur-sm border border-slate-200 p-1">
            <TabsTrigger value="clients" className="gap-2 h-10">
              <Building className="size-4" />
              <span className="hidden sm:inline">Clients</span>
            </TabsTrigger>
            <TabsTrigger value="keywords" className="gap-2 h-10">
              <Hash className="size-4" />
              <span className="hidden sm:inline">Global Keywords</span>
            </TabsTrigger>
            <TabsTrigger value="competitors" className="gap-2 h-10">
              <Target className="size-4" />
              <span className="hidden sm:inline">Competitors</span>
            </TabsTrigger>
            <TabsTrigger value="import" className="gap-2 h-10">
              <Upload className="size-4" />
              <span className="hidden sm:inline">Bulk Import</span>
            </TabsTrigger>
          </TabsList>

          {/* Clients Tab */}
          <TabsContent value="clients" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-slate-900">Client Management</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={loadData}
                  disabled={loading}
                  className="gap-2"
                >
                  <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button
                  onClick={() => setShowClientForm(!showClientForm)}
                  className="gap-2"
                  style={{ backgroundColor: '#0052CC' }}
                >
                  <Plus className="size-4" />
                  Add Client
                </Button>
              </div>
            </div>

            {/* Client Form */}
            {showClientForm && (
              <Card className="p-6 border-2" style={{ borderColor: '#0052CC' }}>
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-slate-900" style={{ fontWeight: 600 }}>New Client</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowClientForm(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label htmlFor="businessName">Business Name *</Label>
                    <Input
                      id="businessName"
                      value={clientForm.businessName}
                      onChange={(e) => setClientForm({ ...clientForm, businessName: e.target.value })}
                      placeholder="e.g., Hussain Business"
                    />
                  </div>

                  <div>
                    <Label htmlFor="area">Area *</Label>
                    <Input
                      id="area"
                      value={clientForm.area}
                      onChange={(e) => setClientForm({ ...clientForm, area: e.target.value })}
                      placeholder="e.g., Gulshan"
                    />
                  </div>

                  <div>
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      value={clientForm.location}
                      onChange={(e) => setClientForm({ ...clientForm, location: e.target.value })}
                      placeholder="e.g., Karachi"
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <select
                      id="category"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      value={clientForm.category}
                      onChange={(e) => setClientForm({ ...clientForm, category: e.target.value })}
                    >
                      <option value="">-- Select Category --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input
                      id="phoneNumber"
                      value={clientForm.phoneNumber}
                      onChange={(e) => setClientForm({ ...clientForm, phoneNumber: e.target.value })}
                      placeholder="e.g., +92 300 1234567"
                    />
                  </div>

                  <div>
                    <Label htmlFor="websiteUrl">Website URL</Label>
                    <Input
                      id="websiteUrl"
                      value={clientForm.websiteUrl}
                      onChange={(e) => setClientForm({ ...clientForm, websiteUrl: e.target.value })}
                      placeholder="e.g., https://example.com"
                    />
                  </div>
                </div>

                {/* Keyword Selection */}
                <div className="mb-4">
                  <Label>Assign Keywords{clientForm.category && ` (${clientForm.category})`}</Label>
                  <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                    {globalKeywords.length === 0 ? (
                      <p className="text-sm text-slate-400">No keywords available. Add global keywords first.</p>
                    ) : (() => {
                      // Filter keywords by selected category
                      const filteredKeywords = clientForm.category
                        ? globalKeywords.filter(kw => kw.category && kw.category.toLowerCase() === clientForm.category.toLowerCase())
                        : globalKeywords;
                      
                      if (filteredKeywords.length === 0) {
                        return (
                          <p className="text-sm text-slate-400">
                            No keywords available for category &quot;{clientForm.category}&quot;. Select a different category or add keywords for this category.
                          </p>
                        );
                      }
                      
                      return (
                        <div className="flex flex-wrap gap-2">
                          {filteredKeywords.map((kw) => (
                            <Badge
                              key={kw.id}
                              className="cursor-pointer px-3 py-1.5"
                              style={{
                                backgroundColor: clientForm.selectedKeywordIds.includes(kw.id) ? '#0052CC' : '#E2E8F0',
                                color: clientForm.selectedKeywordIds.includes(kw.id) ? 'white' : '#64748B',
                              }}
                              onClick={() => toggleKeywordSelection(
                                kw.id,
                                clientForm.selectedKeywordIds,
                                (ids) => setClientForm({ ...clientForm, selectedKeywordIds: ids })
                              )}
                            >
                              {kw.keyword}
                            </Badge>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={editingClientId ? handleUpdateClient : handleAddClient}
                    disabled={!clientForm.businessName || !clientForm.area || !clientForm.location || !clientForm.category || loading}
                    className="gap-2"
                    style={{ backgroundColor: '#00C47E' }}
                  >
                    <Save className="size-4" />
                    {editingClientId ? 'Update Client' : 'Save Client'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={editingClientId ? handleCancelClientEdit : () => setShowClientForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {/* Clients List */}
            {loading && <p className="text-center text-slate-500">Loading...</p>}
            
            {!loading && clients.length === 0 && (
              <Card className="p-12 text-center">
                <Building className="size-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No clients yet</p>
                <p className="text-sm text-slate-400">Click "Add Client" to create your first client</p>
              </Card>
            )}

            {!loading && clients.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clients.map((client) => (
                  <Card key={client.id} className="p-4 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="text-slate-900 mb-1" style={{ fontWeight: 600 }}>
                          {client.business_name}
                        </h4>
                        <p className="text-sm text-slate-500">{client.area}, {client.location}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditClient(client)}
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteClient(client.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                        {client.category}
                      </Badge>

                      {client.phone_number && (
                        <p className="text-xs text-slate-500">📞 {client.phone_number}</p>
                      )}

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                        <div 
                          className="text-center p-2 rounded"
                          style={{
                            backgroundColor: client.gbp_score < 50 ? '#FEE2E2' : client.gbp_score < 70 ? '#FEF3C7' : '#DCFCE7'
                          }}
                        >
                          <p 
                            className="text-xs"
                            style={{ color: client.gbp_score < 50 ? '#DC2626' : client.gbp_score < 70 ? '#D97706' : '#16A34A' }}
                          >
                            GBP Score
                          </p>
                          <p 
                            className="text-lg" 
                            style={{ 
                              fontWeight: 700,
                              color: client.gbp_score < 50 ? '#DC2626' : client.gbp_score < 70 ? '#D97706' : '#16A34A'
                            }}
                          >
                            {client.gbp_score}
                          </p>
                        </div>
                        <div className="text-center p-2 bg-red-50 rounded">
                          <p className="text-xs text-red-600">Damage</p>
                          <p className="text-lg text-red-700" style={{ fontWeight: 700 }}>
                            {client.damage_score}%
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Global Keywords Tab */}
          <TabsContent value="keywords" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-slate-900">Global Keywords Management</h3>
              <Button
                onClick={() => setShowKeywordForm(!showKeywordForm)}
                className="gap-2"
                style={{ backgroundColor: '#0052CC' }}
              >
                <Plus className="size-4" />
                Add Keyword
              </Button>
            </div>

            {/* Keyword Form */}
            {showKeywordForm && (
              <Card className="p-6 border-2" style={{ borderColor: '#0052CC' }}>
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-slate-900" style={{ fontWeight: 600 }}>New Global Keyword</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowKeywordForm(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label htmlFor="keyword">Keyword *</Label>
                    <Input
                      id="keyword"
                      value={keywordForm.keyword}
                      onChange={(e) => setKeywordForm({ ...keywordForm, keyword: e.target.value })}
                      placeholder="e.g., plumber service"
                    />
                  </div>

                  <div>
                    <Label htmlFor="keywordCategory">Category</Label>
                    <Input
                      id="keywordCategory"
                      value={keywordForm.category}
                      onChange={(e) => setKeywordForm({ ...keywordForm, category: e.target.value })}
                      placeholder="e.g., Plumbing"
                    />
                  </div>

                  <div>
                    <Label htmlFor="searchVolume">Search Volume</Label>
                    <Input
                      id="searchVolume"
                      type="number"
                      value={keywordForm.searchVolume}
                      onChange={(e) => setKeywordForm({ ...keywordForm, searchVolume: parseInt(e.target.value) || 0 })}
                      placeholder="e.g., 1000"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cpc">CPC ($)</Label>
                    <Input
                      id="cpc"
                      type="number"
                      step="0.01"
                      value={keywordForm.cpc}
                      onChange={(e) => setKeywordForm({ ...keywordForm, cpc: parseFloat(e.target.value) || 0 })}
                      placeholder="e.g., 5.50"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={editingKeywordId ? handleUpdateKeyword : handleAddKeyword}
                    disabled={!keywordForm.keyword || loading}
                    className="gap-2"
                    style={{ backgroundColor: '#00C47E' }}
                  >
                    <Save className="size-4" />
                    {editingKeywordId ? 'Update Keyword' : 'Save Keyword'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={editingKeywordId ? handleCancelKeywordEdit : () => setShowKeywordForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {/* Keywords List */}
            {loading && <p className="text-center text-slate-500">Loading...</p>}
            
            {!loading && globalKeywords.length === 0 && (
              <Card className="p-12 text-center">
                <Hash className="size-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No keywords yet</p>
                <p className="text-sm text-slate-400">Click "Add Keyword" to create your first global keyword</p>
              </Card>
            )}

            {!loading && globalKeywords.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {globalKeywords.map((kw) => (
                  <Card key={kw.id} className="p-3 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 600 }}>
                          {kw.keyword}
                        </h4>
                        {kw.category && (
                          <Badge variant="outline" className="text-xs">
                            {kw.category}
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditKeyword(kw)}
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 -mr-1"
                        >
                          <Edit2 className="size-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteKeyword(kw.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 -mr-2"
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 space-y-1">
                      <p>Vol: {kw.search_volume.toLocaleString()}</p>
                      <p>CPC: ${kw.cpc.toFixed(2)}</p>
                      <p>Comp: {kw.competition}</p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Competitors Tab */}
          <TabsContent value="competitors" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-slate-900">Competitor Management</h3>
              <Button
                onClick={() => setShowCompetitorForm(!showCompetitorForm)}
                className="gap-2"
                style={{ backgroundColor: '#0052CC' }}
              >
                <Plus className="size-4" />
                Add Competitor
              </Button>
            </div>

            {/* Competitor Form */}
            {showCompetitorForm && (
              <Card className="p-6 border-2" style={{ borderColor: '#0052CC' }}>
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-slate-900" style={{ fontWeight: 600 }}>New Competitor</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowCompetitorForm(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label htmlFor="competitorName">Competitor Name *</Label>
                    <Input
                      id="competitorName"
                      value={competitorForm.competitorName}
                      onChange={(e) => setCompetitorForm({ ...competitorForm, competitorName: e.target.value })}
                      placeholder="e.g., Fahid Plumbing"
                    />
                  </div>

                  <div>
                    <Label htmlFor="competitorArea">Area *</Label>
                    <Input
                      id="competitorArea"
                      value={competitorForm.area}
                      onChange={(e) => setCompetitorForm({ ...competitorForm, area: e.target.value })}
                      placeholder="e.g., Gulshan"
                    />
                  </div>

                  <div>
                    <Label htmlFor="competitorCategory">Category</Label>
                    <Input
                      id="competitorCategory"
                      value={competitorForm.category}
                      onChange={(e) => setCompetitorForm({ ...competitorForm, category: e.target.value })}
                      placeholder="e.g., Plumbing"
                    />
                  </div>

                  <div>
                    <Label htmlFor="clientIdSelect">Associate with Client</Label>
                    <select
                      id="clientIdSelect"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      value={competitorForm.clientId}
                      onChange={(e) => setCompetitorForm({ ...competitorForm, clientId: e.target.value })}
                    >
                      <option value="">-- None --</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.business_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Keyword Selection */}
                <div className="mb-4">
                  <Label>Assign Keywords{competitorForm.category && ` (${competitorForm.category})`}</Label>
                  <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                    {globalKeywords.length === 0 ? (
                      <p className="text-sm text-slate-400">No keywords available. Add global keywords first.</p>
                    ) : (() => {
                      // Filter keywords by selected category
                      const filteredKeywords = competitorForm.category
                        ? globalKeywords.filter(kw => kw.category && kw.category.toLowerCase() === competitorForm.category.toLowerCase())
                        : globalKeywords;
                      
                      if (filteredKeywords.length === 0 && competitorForm.category) {
                        return (
                          <p className="text-sm text-slate-400">
                            No keywords available for category &quot;{competitorForm.category}&quot;. Select a different category or add keywords for this category.
                          </p>
                        );
                      }
                      
                      return (
                        <div className="flex flex-wrap gap-2">
                          {filteredKeywords.map((kw) => (
                            <Badge
                              key={kw.id}
                              className="cursor-pointer px-3 py-1.5"
                              style={{
                                backgroundColor: competitorForm.selectedKeywordIds.includes(kw.id) ? '#FF3B30' : '#E2E8F0',
                                color: competitorForm.selectedKeywordIds.includes(kw.id) ? 'white' : '#64748B',
                              }}
                              onClick={() => toggleKeywordSelection(
                                kw.id,
                                competitorForm.selectedKeywordIds,
                                (ids) => setCompetitorForm({ ...competitorForm, selectedKeywordIds: ids })
                              )}
                            >
                              {kw.keyword}
                            </Badge>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={editingCompetitorId ? handleUpdateCompetitor : handleAddCompetitor}
                    disabled={!competitorForm.competitorName || !competitorForm.area || loading}
                    className="gap-2"
                    style={{ backgroundColor: '#00C47E' }}
                  >
                    <Save className="size-4" />
                    {editingCompetitorId ? 'Update Competitor' : 'Save Competitor'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={editingCompetitorId ? handleCancelCompetitorEdit : () => setShowCompetitorForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {/* Competitors List */}
            {loading && <p className="text-center text-slate-500">Loading...</p>}
            
            {!loading && competitors.length === 0 && (
              <Card className="p-12 text-center">
                <Target className="size-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No competitors yet</p>
                <p className="text-sm text-slate-400">Click "Add Competitor" to create your first competitor</p>
              </Card>
            )}

            {!loading && competitors.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {competitors.map((comp) => (
                  <Card key={comp.id} className="p-4 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="text-slate-900 mb-1" style={{ fontWeight: 600 }}>
                          {comp.competitor_name}
                        </h4>
                        <p className="text-sm text-slate-500">{comp.area}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditCompetitor(comp)}
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteCompetitor(comp.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {comp.category && (
                        <Badge className="bg-purple-100 text-purple-700 border-purple-300">
                          {comp.category}
                        </Badge>
                      )}

                      <div className="pt-2 border-t">
                        <p className="text-xs text-slate-500 mb-1">Keywords</p>
                        <p className="text-2xl" style={{ fontWeight: 700, color: '#0052CC' }}>
                          {comp.competitor_keywords?.length || 0}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Bulk Import Tab */}
          <TabsContent value="import" className="space-y-6">
            <div className="mb-6">
              <h3 className="text-slate-900 mb-2">Bulk Import Data</h3>
              <p className="text-sm text-slate-500">
                Import large datasets using Excel files with pre-filled examples. After successful import, switch to other tabs to view your data.
              </p>
            </div>

            {/* Clients Import */}
            <ExcelImport
              type="clients"
              onImport={handleBulkImportClients}
            />

            {/* Keywords Import */}
            <ExcelImport
              type="keywords"
              onImport={handleBulkImportKeywords}
            />

            {/* Competitors Import */}
            <ExcelImport
              type="competitors"
              onImport={handleBulkImportCompetitors}
            />

            {/* Global Keywords Import */}
            <ExcelImport
              type="global_keywords"
              onImport={handleBulkImportGlobalKeywords}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}