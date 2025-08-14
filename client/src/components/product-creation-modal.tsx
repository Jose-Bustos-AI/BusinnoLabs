import { useState, useRef, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  X,
  Plus,
  Eye,
  Save,
  Wand2,
  Image as ImageIcon,
  Video,
  Tag,
  Code,
  DollarSign,
  Globe,
  Sparkles,
  CheckCircle,
  ArrowRight,
  Copy,
  RefreshCw
} from "lucide-react";

interface ProductFormData {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: string;
  imageUrl: string;
  videoUrl: string;
  tags: string[];
  technologies: string[];
  features: string[];
}

interface ProductCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: any;
}

export default function ProductCreationModal({ isOpen, onClose, editingProduct }: ProductCreationModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [activeTab, setActiveTab] = useState("basic");
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<ProductFormData>({
    title: "",
    slug: "",
    shortDescription: "",
    description: "",
    price: "",
    imageUrl: "",
    videoUrl: "",
    tags: [],
    technologies: [],
    features: []
  });
  
  const [tagInput, setTagInput] = useState("");
  const [techInput, setTechInput] = useState("");
  
  // Content blocks state
  const [contentBlocks, setContentBlocks] = useState<any[]>([]);
  const [newBlock, setNewBlock] = useState({
    kind: 'text',
    title: '',
    subtitle: '',
    body_md: '',
    url: '',
    meta_json: {} as any,
    sort_order: 1,
    is_private: false
  });
  const [featureInput, setFeatureInput] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  // Load content blocks for editing
  const { data: blocks = [] } = useQuery<any[]>({
    queryKey: ['/api/products', editingProduct?.id, 'blocks'],
    enabled: !!editingProduct?.id,
  });

  // Initialize form data when editing
  useEffect(() => {
    if (editingProduct) {
      setFormData({
        title: editingProduct.title || "",
        slug: editingProduct.slug || "",
        shortDescription: editingProduct.shortDescription || "",
        description: editingProduct.description || "",
        price: editingProduct.price?.toString() || "",
        imageUrl: editingProduct.imageUrl || "",
        videoUrl: editingProduct.videoUrl || "",
        tags: editingProduct.tags || [],
        technologies: editingProduct.technologies || [],
        features: editingProduct.features || []
      });
      
    } else {
      // Reset form for new product
      setFormData({
        title: "",
        slug: "",
        shortDescription: "",
        description: "",
        price: "",
        imageUrl: "",
        videoUrl: "",
        tags: [],
        technologies: [],
        features: []
      });
      setContentBlocks([]);
    }
    setCurrentStep(1);
    setActiveTab("basic");
  }, [editingProduct, isOpen]);

  // Separate effect for loading blocks to avoid infinite loop
  useEffect(() => {
    if (blocks && blocks.length > 0) {
      setContentBlocks(blocks);
    }
  }, [blocks]);

  // Auto-generate slug from title
  useEffect(() => {
    if (formData.title && !editingProduct) {
      const generatedSlug = formData.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.title, editingProduct]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: (data: ProductFormData) => {
      const endpoint = editingProduct 
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PUT" : "POST";
      
      // Transform data to match schema expectations
      const transformedData = {
        title: data.title,
        slug: data.slug,
        description: data.description,
        shortDescription: data.shortDescription,
        price: data.price, // Keep as string for schema compatibility
        imageUrl: data.imageUrl || null,
        videoUrl: data.videoUrl || null,
        tags: data.tags, // Already array format
        technologies: data.technologies, // Already array format
        features: data.features, // Already array format
        isActive: true,
        // Keep existing values for updates
        ...(editingProduct && {
          salesCount: editingProduct.salesCount || 0,
          rating: editingProduct.rating || "4.5",
          reviewCount: editingProduct.reviewCount || 0
        })
      };
      
      return fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(transformedData),
      }).then(async (res) => {
        if (!res.ok) {
          const errorText = await res.text();
          let errorObj;
          try {
            errorObj = JSON.parse(errorText);
          } catch {
            errorObj = { message: errorText || `HTTP ${res.status}` };
          }
          throw errorObj;
        }
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: editingProduct ? "Producto actualizado" : "Producto creado",
        description: editingProduct 
          ? "El producto se ha actualizado exitosamente"
          : "El nuevo producto se ha creado exitosamente",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      onClose();
    },
    onError: (error: any) => {
      console.error('Product mutation error:', error);
      let errorMessage = "Hubo un error al procesar el producto";
      
      if (error.details) {
        // Zod validation error
        errorMessage = "Error de validación: " + error.details.map((e: any) => e.message).join(", ");
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: editingProduct ? "Error al actualizar" : "Error al crear",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: keyof ProductFormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Content block handlers
  const handleAddBlock = async () => {
    if (!editingProduct?.id) {
      toast({
        title: "Error",
        description: "Debe guardar el producto antes de añadir contenido",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await apiRequest("POST", `/api/admin/products/${editingProduct.id}/blocks`, newBlock);
      const savedBlock = await response.json();
      setContentBlocks(prev => [...prev, savedBlock]);
      setNewBlock({
        kind: 'text',
        title: '',
        subtitle: '',
        body_md: '',
        url: '',
        meta_json: {},
        sort_order: contentBlocks.length + 1,
        is_private: false
      });
      toast({
        title: "Bloque añadido",
        description: "El bloque de contenido se ha añadido correctamente"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error añadiendo bloque",
        variant: "destructive"
      });
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    try {
      await apiRequest("DELETE", `/api/admin/products/blocks/${blockId}`);
      setContentBlocks(prev => prev.filter(block => block.id !== blockId));
      toast({
        title: "Bloque eliminado",
        description: "El bloque de contenido se ha eliminado"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error eliminando bloque",
        variant: "destructive"
      });
    }
  };

  const handleAddTag = (field: 'tags' | 'technologies' | 'features', value: string, setValue: (value: string) => void) => {
    if (value.trim()) {
      const newItem = value.trim();
      if (!formData[field].includes(newItem)) {
        setFormData(prev => ({
          ...prev,
          [field]: [...prev[field], newItem]
        }));
      }
      setValue("");
    }
  };

  const handleRemoveTag = (field: 'tags' | 'technologies' | 'features', index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent, field: 'tags' | 'technologies' | 'features', value: string, setValue: (value: string) => void) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag(field, value, setValue);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    // In a real app, you'd handle file upload here
    toast({
      title: "Función no implementada",
      description: "La subida de archivos se implementará con almacenamiento en la nube",
    });
  };

  const generateSlug = () => {
    const newSlug = formData.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    setFormData(prev => ({ ...prev, slug: newSlug }));
  };

  const getCompletionPercentage = () => {
    const fields = [
      formData.title,
      formData.shortDescription,
      formData.description,
      formData.price,
      formData.imageUrl,
      formData.tags.length > 0,
      formData.technologies.length > 0
    ];
    const completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
  };

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return formData.title && formData.shortDescription && formData.price;
      case 2:
        return formData.description && formData.imageUrl;
      case 3:
        return formData.tags.length > 0 && formData.technologies.length > 0;
      default:
        return true;
    }
  };

  const steps = [
    { id: 1, title: "Información Básica", icon: <Sparkles className="h-4 w-4" /> },
    { id: 2, title: "Contenido Visual", icon: <ImageIcon className="h-4 w-4" /> },
    { id: 3, title: "Tags & Tecnologías", icon: <Tag className="h-4 w-4" /> },
    { id: 4, title: "Vista Previa", icon: <Eye className="h-4 w-4" /> },
    { id: 5, title: "Gestión de Contenido", icon: <Video className="h-4 w-4" /> }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Wand2 className="h-5 w-5 text-blue-600" />
            {editingProduct ? "Editar Producto" : "Crear Nuevo Producto"}
          </DialogTitle>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <CheckCircle className="h-4 w-4 text-green-500" />
              {getCompletionPercentage()}% completado
            </div>
            <Progress value={getCompletionPercentage()} className="flex-1 max-w-xs" />
          </div>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden">
          {/* Left Sidebar - Steps */}
          <div className="w-64 border-r bg-gray-50 p-4">
            <div className="space-y-2">
              {steps.map((step) => (
                <button
                  key={step.id}
                  onClick={() => setCurrentStep(step.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                    currentStep === step.id 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'hover:bg-white hover:shadow-sm'
                  }`}
                >
                  {step.icon}
                  <span className="font-medium">{step.title}</span>
                  {step.id < currentStep && (
                    <CheckCircle className="h-4 w-4 text-green-500 ml-auto" />
                  )}
                </button>
              ))}
            </div>

            <Separator className="my-6" />
            
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-gray-700">Acciones Rápidas</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={generateSlug}
                className="w-full justify-start"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Generar Slug
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="w-full justify-start"
              >
                <Upload className="h-4 w-4 mr-2" />
                Subir Imagen
              </Button>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex">
            {/* Form Section */}
            <div className="flex-1 p-6 overflow-y-auto">
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold">Información Básica</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="title">Título del Producto *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => handleInputChange('title', e.target.value)}
                        placeholder="Ej: Dashboard Analytics SaaS"
                        className="mt-1 text-lg"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="slug">Slug URL *</Label>
                      <div className="flex mt-1">
                        <Input
                          id="slug"
                          value={formData.slug}
                          onChange={(e) => handleInputChange('slug', e.target.value)}
                          placeholder="dashboard-analytics-saas"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={generateSlug}
                          className="ml-2"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="price">Precio (USD) *</Label>
                      <div className="relative mt-1">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="price"
                          type="number"
                          value={formData.price}
                          onChange={(e) => handleInputChange('price', e.target.value)}
                          placeholder="49"
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="shortDescription">Descripción Corta *</Label>
                    <Textarea
                      id="shortDescription"
                      value={formData.shortDescription}
                      onChange={(e) => handleInputChange('shortDescription', e.target.value)}
                      placeholder="Una breve descripción que aparecerá en el catálogo..."
                      className="mt-1"
                      rows={2}
                    />
                    <div className="text-xs text-gray-500 mt-1">
                      {formData.shortDescription.length}/150 caracteres
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <ImageIcon className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold">Contenido Visual</h3>
                  </div>

                  <div>
                    <Label htmlFor="description">Descripción Completa *</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Descripción detallada del producto, sus características, beneficios..."
                      className="mt-1 min-h-[120px]"
                      rows={6}
                    />
                  </div>

                  <div>
                    <Label htmlFor="imageUrl">URL de Imagen del Producto *</Label>
                    <div className="mt-1">
                      <Input
                        id="imageUrl"
                        value={formData.imageUrl}
                        onChange={(e) => handleInputChange('imageUrl', e.target.value)}
                        placeholder="https://ejemplo.com/imagen-producto.jpg"
                        className="mb-2"
                      />
                      <div
                        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                          isDragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
                        }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                      >
                        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">
                          Arrastra una imagen aquí o{' '}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-blue-600 hover:text-blue-500"
                          >
                            selecciona un archivo
                          </button>
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PNG, JPG hasta 2MB (próximamente)
                        </p>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={() => {
                          toast({
                            title: "Función no implementada",
                            description: "La subida de archivos se implementará próximamente",
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="videoUrl">URL del Video (Opcional)</Label>
                    <div className="relative mt-1">
                      <Video className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="videoUrl"
                        value={formData.videoUrl}
                        onChange={(e) => handleInputChange('videoUrl', e.target.value)}
                        placeholder="https://youtube.com/watch?v=..."
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Tag className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold">Tags & Tecnologías</h3>
                  </div>

                  <div>
                    <Label htmlFor="tags">Tags del Producto *</Label>
                    <div className="mt-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Input
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyPress={(e) => handleKeyPress(e, 'tags', tagInput, setTagInput)}
                          placeholder="dashboard, analytics, saas..."
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          onClick={() => handleAddTag('tags', tagInput, setTagInput)}
                          size="sm"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="flex items-center gap-1">
                            {tag}
                            <button
                              type="button"
                              onClick={() => handleRemoveTag('tags', index)}
                              className="hover:text-red-500"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="technologies">Tecnologías *</Label>
                    <div className="mt-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Input
                          value={techInput}
                          onChange={(e) => setTechInput(e.target.value)}
                          onKeyPress={(e) => handleKeyPress(e, 'technologies', techInput, setTechInput)}
                          placeholder="React, Node.js, PostgreSQL..."
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          onClick={() => handleAddTag('technologies', techInput, setTechInput)}
                          size="sm"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.technologies.map((tech, index) => (
                          <Badge key={index} variant="outline" className="flex items-center gap-1">
                            <Code className="h-3 w-3" />
                            {tech}
                            <button
                              type="button"
                              onClick={() => handleRemoveTag('technologies', index)}
                              className="hover:text-red-500"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="features">Características Principales</Label>
                    <div className="mt-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Input
                          value={featureInput}
                          onChange={(e) => setFeatureInput(e.target.value)}
                          onKeyPress={(e) => handleKeyPress(e, 'features', featureInput, setFeatureInput)}
                          placeholder="Dashboard intuitivo, Reportes en tiempo real..."
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          onClick={() => handleAddTag('features', featureInput, setFeatureInput)}
                          size="sm"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.features.map((feature, index) => (
                          <Badge key={index} variant="default" className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            {feature}
                            <button
                              type="button"
                              onClick={() => handleRemoveTag('features', index)}
                              className="hover:text-red-500"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Eye className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold">Vista Previa del Producto</h3>
                  </div>

                  <Card className="border-2">
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                          {formData.imageUrl ? (
                            <img
                              src={formData.imageUrl}
                              alt={formData.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="h-8 w-8 text-gray-400" />
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1">
                          <h3 className="text-xl font-bold mb-1">
                            {formData.title || "Título del producto"}
                          </h3>
                          <p className="text-gray-600 mb-3">
                            {formData.shortDescription || "Descripción corta del producto"}
                          </p>
                          <div className="flex items-center gap-4 mb-3">
                            <span className="text-2xl font-bold text-green-600">
                              ${formData.price || "0"}
                            </span>
                            <span className="text-gray-500">•</span>
                            <span className="text-gray-500">/{formData.slug || "slug"}</span>
                          </div>
                          
                          <div className="space-y-2">
                            {formData.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {formData.tags.slice(0, 3).map((tag, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                                {formData.tags.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{formData.tags.length - 3} más
                                  </Badge>
                                )}
                              </div>
                            )}
                            
                            {formData.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {formData.technologies.slice(0, 4).map((tech, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {tech}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {formData.description && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Descripción Completa</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 whitespace-pre-wrap">
                          {formData.description}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Video className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold">Gestión de Contenido</h3>
                  </div>

                  {/* Existing Content Blocks */}
                  {contentBlocks.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="font-medium">Bloques de Contenido Existentes</h4>
                      {contentBlocks.map((block, index) => (
                        <Card key={block.id || index} className="border">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant={block.is_private ? "destructive" : "secondary"}>
                                    {block.is_private ? "Privado" : "Público"}
                                  </Badge>
                                  <Badge variant="outline">{block.kind}</Badge>
                                  <span className="text-sm text-gray-500">Orden: {block.sort_order}</span>
                                </div>
                                <h5 className="font-medium mb-1">{block.title}</h5>
                                {block.subtitle && <p className="text-sm text-gray-600 mb-2">{block.subtitle}</p>}
                                {block.url && (
                                  <p className="text-xs text-blue-600 truncate">{block.url}</p>
                                )}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteBlock(block.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* Add New Content Block Form */}
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="font-medium">Añadir Nuevo Bloque de Contenido</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="blockKind">Tipo de Contenido</Label>
                        <select
                          id="blockKind"
                          value={newBlock.kind}
                          onChange={(e) => setNewBlock({...newBlock, kind: e.target.value})}
                          className="w-full mt-1 p-2 border rounded-md"
                        >
                          <option value="text">Texto</option>
                          <option value="video">Video</option>
                          <option value="requirements">Requisitos</option>
                          <option value="faq">FAQ</option>
                          <option value="doc">Documentación</option>
                          <option value="repo">Repositorio</option>
                          <option value="download">Descarga</option>
                          <option value="quick_links">Enlaces Rápidos</option>
                          <option value="changelog">Changelog</option>
                        </select>
                      </div>

                      <div>
                        <Label htmlFor="blockPrivacy">Visibilidad</Label>
                        <select
                          id="blockPrivacy"
                          value={newBlock.is_private ? "private" : "public"}
                          onChange={(e) => setNewBlock({...newBlock, is_private: e.target.value === "private"})}
                          className="w-full mt-1 p-2 border rounded-md"
                        >
                          <option value="public">Público (visible para todos)</option>
                          <option value="private">Privado (solo compradores)</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="blockTitle">Título</Label>
                        <Input
                          id="blockTitle"
                          value={newBlock.title}
                          onChange={(e) => setNewBlock({...newBlock, title: e.target.value})}
                          placeholder="Ej: Tutorial de Instalación"
                          className="mt-1"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="blockSubtitle">Subtítulo (opcional)</Label>
                        <Input
                          id="blockSubtitle"
                          value={newBlock.subtitle}
                          onChange={(e) => setNewBlock({...newBlock, subtitle: e.target.value})}
                          placeholder="Ej: Configuración paso a paso en 15 minutos"
                          className="mt-1"
                        />
                      </div>

                      {(newBlock.kind === 'video' || newBlock.kind === 'repo' || newBlock.kind === 'download') && (
                        <div className="md:col-span-2">
                          <Label htmlFor="blockUrl">URL</Label>
                          <Input
                            id="blockUrl"
                            value={newBlock.url}
                            onChange={(e) => setNewBlock({...newBlock, url: e.target.value})}
                            placeholder={
                              newBlock.kind === 'video' ? "https://www.youtube.com/embed/..." :
                              newBlock.kind === 'repo' ? "https://github.com/usuario/repo" :
                              "https://example.com/download.zip"
                            }
                            className="mt-1"
                          />
                        </div>
                      )}

                      <div className="md:col-span-2">
                        <Label htmlFor="blockContent">Contenido</Label>
                        <Textarea
                          id="blockContent"
                          value={newBlock.body_md}
                          onChange={(e) => setNewBlock({...newBlock, body_md: e.target.value})}
                          placeholder="Descripción del contenido..."
                          className="mt-1 min-h-[100px]"
                          rows={4}
                        />
                      </div>

                      <div>
                        <Label htmlFor="blockOrder">Orden</Label>
                        <Input
                          id="blockOrder"
                          type="number"
                          value={newBlock.sort_order}
                          onChange={(e) => setNewBlock({...newBlock, sort_order: parseInt(e.target.value) || 1})}
                          className="mt-1"
                          min="1"
                        />
                      </div>

                      {newBlock.kind === 'video' && (
                        <div>
                          <Label htmlFor="videoDuration">Duración (minutos)</Label>
                          <Input
                            id="videoDuration"
                            type="number"
                            value={newBlock.meta_json?.duration_min || ''}
                            onChange={(e) => setNewBlock({
                              ...newBlock, 
                              meta_json: {...newBlock.meta_json, duration_min: parseInt(e.target.value) || 0, embed: true}
                            })}
                            placeholder="15"
                            className="mt-1"
                          />
                        </div>
                      )}
                    </div>

                    <Button 
                      onClick={handleAddBlock}
                      className="w-full"
                      disabled={!newBlock.title}
                      data-testid="button-add-content-block"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Añadir Bloque de Contenido
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Preview Panel */}
            <div className="w-80 border-l bg-gray-50 p-4">
              <h4 className="font-medium mb-4">Vista Previa en Vivo</h4>
              <Card className="mb-4">
                <CardContent className="p-3">
                  <div className="aspect-video bg-gray-100 rounded mb-3 overflow-hidden">
                    {formData.imageUrl ? (
                      <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <h5 className="font-semibold text-sm mb-1">
                    {formData.title || "Título del producto"}
                  </h5>
                  <p className="text-xs text-gray-600 mb-2">
                    {formData.shortDescription || "Descripción corta"}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-green-600">
                      ${formData.price || "0"}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {formData.tags[0] || "tag"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span>Título:</span>
                  <span className={formData.title ? "text-green-600" : "text-red-500"}>
                    {formData.title ? "✓" : "✗"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Descripción:</span>
                  <span className={formData.shortDescription ? "text-green-600" : "text-red-500"}>
                    {formData.shortDescription ? "✓" : "✗"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Precio:</span>
                  <span className={formData.price ? "text-green-600" : "text-red-500"}>
                    {formData.price ? "✓" : "✗"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Imagen:</span>
                  <span className={formData.imageUrl ? "text-green-600" : "text-red-500"}>
                    {formData.imageUrl ? "✓" : "✗"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tags ({formData.tags.length}):</span>
                  <span className={formData.tags.length > 0 ? "text-green-600" : "text-red-500"}>
                    {formData.tags.length > 0 ? "✓" : "✗"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={mutation.isPending}
              >
                Cancelar
              </Button>
              {currentStep > 1 && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(prev => prev - 1)}
                >
                  Anterior
                </Button>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {currentStep < 4 ? (
                <Button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={!canProceedToNextStep()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Siguiente
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : currentStep === 4 ? (
                <div className="flex gap-2">
                  <Button
                    onClick={() => setCurrentStep(5)}
                    variant="outline"
                    disabled={!editingProduct}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Gestionar Contenido
                    <Video className="h-4 w-4 ml-2" />
                  </Button>
                  <Button
                    onClick={() => mutation.mutate(formData)}
                    disabled={mutation.isPending || getCompletionPercentage() < 80}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {mutation.isPending && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                    <Save className="h-4 w-4 mr-2" />
                    {editingProduct ? "Actualizar Producto" : "Crear Producto"}
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => mutation.mutate(formData)}
                  disabled={mutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {mutation.isPending && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                  <Save className="h-4 w-4 mr-2" />
                  Finalizar Edición
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}