import { useMemo, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { SettingsIcon } from "lucide-react";
import useMLFetch from "@/hook/use-ml-fetch";
import { API_URL, ML_API_URL } from "@/ultils/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import mlApi from "@/ultils/ml-axios";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { PopoverClose } from "@radix-ui/react-popover";
import { toast } from "sonner";
import api from "@/ultils/axios";

export type Model = {
  name: string;
  description: string;
  is_active: boolean;
  memory_usage_mb: number;
  unified_endpoints: {
    inference: string;
    info: string;
    health: string;
    activate: string;
  };
};

const Setting = () => {
  const [open, setOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [showChangeModel, setShowChangeModel] = useState<boolean>(false);
  const [isLoadingActivateModel, setIsLoadingActivateModel] =
    useState<boolean>(false);
  const { data, loading, refresh } = useMLFetch<{
    models: Model[];
    timestamp: number;
  }>(ML_API_URL.MODELS);
  const [isLoadingDeactivateModel, setIsLoadingDeactivateModel] =
    useState<boolean>(false);

  const currentModel = useMemo(
    () => (data?.models || []).filter((model) => model.is_active),
    [data?.models]
  );

  const handleChangeModel = (isActive: boolean, modelName: string) => {
    if (isActive) {
      setIsLoadingActivateModel(true);
    } else {
      setIsLoadingDeactivateModel(true);
    }
    mlApi
      .post(ML_API_URL.ACTIVATE_MODEL, {
        model_name: modelName,
        is_active: isActive,
      })
      .then(() => {
        if (isActive) {
          api
            .post(API_URL.SETTING_CONFIG, {
              model_name: modelName,
            })
            .then(() => {
              refresh();
              setShowChangeModel(false);
              setSelectedModel(null);
              toast.success("Model changed successfully");
            });
        } else {
          refresh();
          setShowChangeModel(false);
          setSelectedModel(null);
          toast.success("Model changed successfully");
        }
      })
      .catch((err) => {
        console.log(err);
        toast.error("Failed to change model");
      })
      .finally(() => {
        setIsLoadingActivateModel(false);
        setIsLoadingDeactivateModel(false);
      });
  };

  const renderContent = () => {
    if (loading) {
      return <div>Loading...</div>;
    }
    return (
      <div>
        {currentModel && currentModel.length > 0 && (
          <div className="text-md font-bold">Current Model</div>
        )}
        {currentModel && currentModel.length > 0 ? (
          currentModel?.map((model) => (
            <div className="border rounded-md p-4 mt-3" key={model.name}>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <div className="text-md">Model Name:</div>
                  <div className="text-md text-primary">{model?.name}</div>
                </div>
                <div className="flex gap-2">
                  <div className="text-md">Model Description: </div>
                  <div className="text-md text-primary">
                    {model?.description}
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="text-md">Memory Usage:</div>
                  <div className="text-md text-primary">
                    {model?.memory_usage_mb}
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button size="sm" variant="outline">
                        Deactivate
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent>
                      <div>Are you sure you want to deactivate this model?</div>
                      <div className="flex gap-2 justify-end mt-4">
                        <PopoverClose asChild>
                          <Button variant="outline" size="sm">
                            Cancel
                          </Button>
                        </PopoverClose>
                        <PopoverClose asChild>
                          <Button
                            size="sm"
                            onClick={() => handleChangeModel(false, model.name)}
                            disabled={isLoadingDeactivateModel}
                          >
                            {isLoadingDeactivateModel
                              ? "Deactivating..."
                              : "Deactivate"}
                          </Button>
                        </PopoverClose>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-lg text-muted-foreground mt-4 text-center">
            No active model
          </div>
        )}

        <div className="mt-4 border-t pt-4">
          {!showChangeModel && (
            <div className="flex gap-2 justify-end">
              <Button onClick={() => setShowChangeModel(true)}>
                Change Model
              </Button>
            </div>
          )}
          {showChangeModel && (
            <div>
              <Select
                value={selectedModel?.name}
                onValueChange={(value) => {
                  setSelectedModel(
                    data?.models.find((model) => model.name === value) || null
                  );
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>

                <SelectContent>
                  {data?.models
                    .filter((model) => !model.is_active)
                    .map((model) => (
                      <SelectItem key={model.name} value={model.name}>
                        {model.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {selectedModel && (
                <div className="mt-2">
                  <div className="border rounded-md p-4">
                    <div className="text-md font-bold">Model Preview</div>
                    <div className="flex flex-col gap-2 mt-4">
                      <div className="flex gap-2">
                        <div className="text-md">Model Name:</div>
                        <div className="text-md text-primary">
                          {selectedModel?.name}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="text-md">Model Description: </div>
                        <div className="text-md text-primary">
                          {selectedModel?.description}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="text-md">Memory Usage:</div>
                        <div className="text-md text-primary">
                          {selectedModel?.memory_usage_mb}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end mt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowChangeModel(false);
                        setSelectedModel(null);
                        setOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() =>
                        handleChangeModel(true, selectedModel?.name || "")
                      }
                      disabled={isLoadingActivateModel || !selectedModel}
                    >
                      {isLoadingActivateModel
                        ? "Activating..."
                        : "Activate Model"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <SettingsIcon className="w-4 h-4" />
          Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <DialogDescription>{renderContent()}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
};

export default Setting;
