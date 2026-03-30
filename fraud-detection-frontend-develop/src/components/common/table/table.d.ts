/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ColumnType {
  [key: string | number | symbol]: any;
}

export interface Column<T extends ColumnType = any> {
  key: string;
  title?: React.ReactNode;
  render?: (data: T, index: number) => ReactNode;
}

interface TableProps<T extends ColumnType = any> {
  columns: Column<T>[];
  data: T[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    className?: string;
    onChange: (page: number, pageSize: number) => void;
  };
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onRowClick?: (data: T, index: number) => void;
}
