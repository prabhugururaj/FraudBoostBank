import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Table as TableShadcn,
} from "@/components/ui/table";
import type { ColumnType, TableProps } from "./table";
import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Loader2 } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Table = <T extends ColumnType = any>({
  columns,
  data,
  className,
  onRowClick,
  pagination,
  loading,
  containerClassName,
  trClassName,
  tdClassName,
}: TableProps<T> & {
  containerClassName?: string;
  trClassName?: string;
  tdClassName?: string;
}) => {
  return (
    <div className={containerClassName}>
      <TableShadcn className={className}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key}>{column.title}</TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.length === 0 && !loading && (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24">
                <div className="flex items-center justify-center text-muted-foreground text-lg">
                  No data
                </div>
              </TableCell>
            </TableRow>
          )}

          {loading && (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24">
                <div className="flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              </TableCell>
            </TableRow>
          )}
          {!loading &&
            data.map((row, index) => (
              <TableRow
                key={row.id}
                onClick={() => onRowClick?.(row, index)}
                className={cn(onRowClick && "cursor-pointer", trClassName)}
              >
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={cn(onRowClick && "cursor-pointer", tdClassName)}
                  >
                    {column.render
                      ? column.render(row, index)
                      : row[column.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </TableShadcn>
      {pagination && pagination.total > pagination.pageSize && (
        <Pagination
          className={cn("flex justify-end mt-4", pagination?.className)}
        >
          <PaginationContent>
            <PaginationItem
              onClick={() => {
                if (pagination.page > 1) {
                  pagination?.onChange(
                    pagination.page - 1,
                    pagination.pageSize
                  );
                }
              }}
            >
              <PaginationPrevious href="#" />
            </PaginationItem>
            {Array.from({
              length: Math.ceil(pagination.total / pagination.pageSize),
            }).map((_, index) => {
              if (index === 0) {
                return (
                  <>
                    <PaginationItem key={index}>
                      <PaginationLink
                        href="#"
                        className={cn(
                          pagination.page === index + 1 &&
                            "bg-primary text-white"
                        )}
                        onClick={() => {
                          pagination?.onChange(1, pagination.pageSize);
                        }}
                      >
                        {index + 1}
                      </PaginationLink>
                    </PaginationItem>
                    {pagination.page > 3 && (
                      <PaginationItem>
                        <PaginationEllipsis />
                      </PaginationItem>
                    )}
                  </>
                );
              }
              if (
                index ===
                Math.ceil(pagination.total / pagination.pageSize) - 1
              ) {
                return (
                  <>
                    {pagination.page <
                      Math.ceil(pagination.total / pagination.pageSize) - 2 && (
                      <PaginationItem>
                        <PaginationEllipsis />
                      </PaginationItem>
                    )}
                    <PaginationItem key={index}>
                      <PaginationLink
                        href="#"
                        className={cn(
                          pagination.page === index + 1 &&
                            "bg-primary text-white"
                        )}
                        onClick={() => {
                          pagination?.onChange(
                            Math.ceil(pagination.total / pagination.pageSize),
                            pagination.pageSize
                          );
                        }}
                      >
                        {index + 1}
                      </PaginationLink>
                    </PaginationItem>
                  </>
                );
              }

              if (index > pagination.page + 2 || index < pagination.page - 2) {
                return null;
              }

              if (pagination.page === index + 1) {
                return (
                  <PaginationItem
                    key={index}
                    onClick={() => {
                      pagination?.onChange(index + 1, pagination.pageSize);
                    }}
                  >
                    <PaginationLink href="#" className="bg-primary text-white">
                      {index + 1}
                    </PaginationLink>
                  </PaginationItem>
                );
              }

              return (
                <PaginationItem
                  key={index}
                  onClick={() => {
                    if (pagination.page !== index + 1) {
                      pagination?.onChange(index + 1, pagination.pageSize);
                    }
                  }}
                >
                  <PaginationLink href="#">{index + 1}</PaginationLink>
                </PaginationItem>
              );
            })}
            {/* <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem> */}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={() => {
                  if (
                    pagination.page <
                    Math.ceil(pagination.total / pagination.pageSize)
                  ) {
                    pagination?.onChange(
                      pagination.page + 1,
                      pagination.pageSize
                    );
                  }
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
};

export default Table;
