import { useMutation, useQuery } from '@tanstack/react-query';
import { PrinterService, type SaleWithItems, type PurchaseWithItems, type SalaryPaymentWithEmployee } from '@/services/printer.service';
import * as pdfService from '@/services/pdf.service';

export function usePrinterConnected() {
  return useQuery({
    queryKey: ['printer', 'connected'],
    queryFn: () => PrinterService.isConnected(),
  });
}

export function usePrintSaleReceipt() {
  return useMutation({
    mutationFn: (sale: SaleWithItems) => PrinterService.printSaleReceipt(sale),
  });
}

export function usePrintPurchaseReceipt() {
  return useMutation({
    mutationFn: (purchase: PurchaseWithItems) => PrinterService.printPurchaseReceipt(purchase),
  });
}

export function useShareSalePDF() {
  return useMutation({
    mutationFn: async (sale: SaleWithItems) => {
      const uri = await pdfService.generateSalePDF(sale);
      await pdfService.sharePDF(uri, `Invoice ${sale.saleNumber}`);
      return uri;
    },
  });
}

export function useViewSalePDF() {
  return useMutation({
    mutationFn: async (sale: SaleWithItems) => {
      const uri = await pdfService.generateSalePDF(sale);
      await pdfService.viewPDF(uri);
      return uri;
    },
  });
}

export function useSharePurchasePDF() {
  return useMutation({
    mutationFn: async (purchase: PurchaseWithItems) => {
      const uri = await pdfService.generatePurchasePDF(purchase);
      await pdfService.sharePDF(uri, `Purchase ${purchase.purchaseNumber}`);
      return uri;
    },
  });
}

export function useViewPurchasePDF() {
  return useMutation({
    mutationFn: async (purchase: PurchaseWithItems) => {
      const uri = await pdfService.generatePurchasePDF(purchase);
      await pdfService.viewPDF(uri);
      return uri;
    },
  });
}

export function usePrintPaySlip() {
  return useMutation({
    mutationFn: (payment: SalaryPaymentWithEmployee) => PrinterService.printPaySlip(payment),
  });
}

export function useSharePaySlipPDF() {
  return useMutation({
    mutationFn: async (payment: SalaryPaymentWithEmployee) => {
      const uri = await pdfService.generatePaySlipPDF(payment);
      await pdfService.sharePDF(uri, `Pay Slip — ${payment.periodLabel}`);
      return uri;
    },
  });
}
