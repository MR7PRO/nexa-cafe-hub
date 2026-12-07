export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details_json: Json | null
          entity: string
          entity_id: string | null
          id: string
          tenant_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details_json?: Json | null
          entity: string
          entity_id?: string | null
          id?: string
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details_json?: Json | null
          entity?: string
          entity_id?: string | null
          id?: string
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_balance_movements: {
        Row: {
          balance_after: number
          balance_before: number
          balance_id: string | null
          change_minutes: number
          created_at: string
          customer_id: string
          id: string
          movement_type: string
          performed_by: string | null
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          balance_before: number
          balance_id?: string | null
          change_minutes: number
          created_at?: string
          customer_id: string
          id?: string
          movement_type: string
          performed_by?: string | null
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          tenant_id: string
        }
        Update: {
          balance_after?: number
          balance_before?: number
          balance_id?: string | null
          change_minutes?: number
          created_at?: string
          customer_id?: string
          id?: string
          movement_type?: string
          performed_by?: string | null
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_balance_movements_balance_id_fkey"
            columns: ["balance_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_balance_movements_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_balance_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_balances: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          package_id: string
          purchased_at: string
          remaining_minutes: number
          sold_by: string | null
          tenant_id: string | null
          total_minutes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          package_id: string
          purchased_at?: string
          remaining_minutes: number
          sold_by?: string | null
          tenant_id?: string | null
          total_minutes: number
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          package_id?: string
          purchased_at?: string
          remaining_minutes?: number
          sold_by?: string | null
          tenant_id?: string | null
          total_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_balances_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_balances_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "loyalty_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_balances_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      device_maintenance: {
        Row: {
          created_at: string
          description: string | null
          device_id: string
          id: string
          issue_type: string
          opened_at: string
          opened_by: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          device_id: string
          id?: string
          issue_type?: string
          opened_at?: string
          opened_by?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          device_id?: string
          id?: string
          issue_type?: string
          opened_at?: string
          opened_by?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_maintenance_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_maintenance_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          created_at: string
          default_rate_plan_id: string | null
          id: string
          is_active: boolean
          location: string | null
          model: string | null
          name: string
          notes: string | null
          serial_number: string | null
          tenant_id: string | null
          type: Database["public"]["Enums"]["device_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_rate_plan_id?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          model?: string | null
          name: string
          notes?: string | null
          serial_number?: string | null
          tenant_id?: string | null
          type?: Database["public"]["Enums"]["device_type"]
        }
        Update: {
          created_at?: string
          default_rate_plan_id?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          serial_number?: string | null
          tenant_id?: string | null
          type?: Database["public"]["Enums"]["device_type"]
        }
        Relationships: [
          {
            foreignKeyName: "devices_default_rate_plan_id_fkey"
            columns: ["default_rate_plan_id"]
            isOneToOne: false
            referencedRelation: "rate_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_ils: number
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          tenant_id: string | null
          title: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_ils: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          tenant_id?: string | null
          title: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount_ils?: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          tenant_id?: string | null
          title?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          created_at: string
          id: string
          movement_type: string
          performed_by: string | null
          product_id: string
          quantity_after: number | null
          quantity_before: number | null
          quantity_change: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          supplier: string | null
          tenant_id: string | null
          unit_cost_ils: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movement_type: string
          performed_by?: string | null
          product_id: string
          quantity_after?: number | null
          quantity_before?: number | null
          quantity_change: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          supplier?: string | null
          tenant_id?: string | null
          unit_cost_ils?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          movement_type?: string
          performed_by?: string | null
          product_id?: string
          quantity_after?: number | null
          quantity_before?: number | null
          quantity_change?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          supplier?: string | null
          tenant_id?: string | null
          unit_cost_ils?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          code: string
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          used_count: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          used_count?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
          used_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_packages: {
        Row: {
          bonus_hours: number
          created_at: string
          hours_included: number
          id: string
          is_active: boolean
          name: string
          price_ils: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_hours?: number
          created_at?: string
          hours_included: number
          id?: string
          is_active?: boolean
          name: string
          price_ils: number
          tenant_id?: string | null
        }
        Update: {
          bonus_hours?: number
          created_at?: string
          hours_included?: number
          id?: string
          is_active?: boolean
          name?: string
          price_ils?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_packages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_ils: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          tenant_id: string | null
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          amount_ils: number
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          tenant_id?: string | null
          ticket_id: string
        }
        Update: {
          amount_ils?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          tenant_id?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          category_id: string | null
          cost_price_ils: number | null
          created_at: string
          id: string
          is_active: boolean
          low_stock_threshold: number | null
          name: string
          sell_price_ils: number
          sku: string | null
          stock_qty: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          category_id?: string | null
          cost_price_ils?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number | null
          name: string
          sell_price_ils: number
          sku?: string | null
          stock_qty?: number | null
          tenant_id?: string | null
        }
        Update: {
          barcode?: string | null
          category_id?: string | null
          cost_price_ils?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number | null
          name?: string
          sell_price_ils?: number
          sku?: string | null
          stock_qty?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          name: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id: string
          name: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          applies_to: string
          created_at: string
          created_by: string | null
          description: string | null
          discount_type: string
          discount_value: number
          end_date: string | null
          id: string
          is_active: boolean
          name: string
          start_date: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          applies_to?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean
          name: string
          start_date?: string
          tenant_id?: string | null
        }
        Update: {
          applies_to?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean
          name?: string
          start_date?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_plans: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          min_charge_ils: number | null
          name: string
          price_per_hour_ils: number
          rounding_minutes: number | null
          schedule_rules_json: Json | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          min_charge_ils?: number | null
          name: string
          price_per_hour_ils: number
          rounding_minutes?: number | null
          schedule_rules_json?: Json | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          min_charge_ils?: number | null
          name?: string
          price_per_hour_ils?: number
          rounding_minutes?: number | null
          schedule_rules_json?: Json | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rate_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          device_id: string
          end_time: string
          fulfilled_at: string | null
          id: string
          notes: string | null
          reserved_date: string
          session_id: string | null
          start_time: string
          status: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          device_id: string
          end_time: string
          fulfilled_at?: string | null
          id?: string
          notes?: string | null
          reserved_date: string
          session_id?: string | null
          start_time: string
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          device_id?: string
          end_time?: string
          fulfilled_at?: string | null
          id?: string
          notes?: string | null
          reserved_date?: string
          session_id?: string | null
          start_time?: string
          status?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_requests: {
        Row: {
          actor_id: string
          created_at: string
          operation: string
          payload: NonNullable<Json>
          request_id: string
          result: Json | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          operation: string
          payload: NonNullable<Json>
          request_id: string
          result?: Json | null
          tenant_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          operation?: string
          payload?: NonNullable<Json>
          request_id?: string
          result?: Json | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_requests_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          billed_minutes: number | null
          controller_count: number | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          device_id: string
          discount_ils: number | null
          effective_rate_ils: number | null
          end_time: string | null
          id: string
          paid_from_balance: boolean
          pause_started_at: string | null
          paused_seconds: number
          payment_status: string
          rate_min_charge_snapshot: number | null
          rate_plan_id: string
          rate_price_per_hour_snapshot: number | null
          rate_rounding_minutes_snapshot: number | null
          reservation_id: string | null
          session_mode: string | null
          settled_at: string | null
          start_time: string
          status: Database["public"]["Enums"]["session_status"]
          subtotal_ils: number | null
          tenant_id: string | null
          ticket_id: string | null
          timer_minutes: number | null
          total_ils: number | null
        }
        ComputedFields: never
        Insert: {
          billed_minutes?: number | null
          controller_count?: number | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          device_id: string
          discount_ils?: number | null
          effective_rate_ils?: number | null
          end_time?: string | null
          id?: string
          paid_from_balance?: boolean
          pause_started_at?: string | null
          paused_seconds?: number
          payment_status?: string
          rate_min_charge_snapshot?: number | null
          rate_plan_id: string
          rate_price_per_hour_snapshot?: number | null
          rate_rounding_minutes_snapshot?: number | null
          reservation_id?: string | null
          session_mode?: string | null
          settled_at?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["session_status"]
          subtotal_ils?: number | null
          tenant_id?: string | null
          ticket_id?: string | null
          timer_minutes?: number | null
          total_ils?: number | null
        }
        Update: {
          billed_minutes?: number | null
          controller_count?: number | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          device_id?: string
          discount_ils?: number | null
          effective_rate_ils?: number | null
          end_time?: string | null
          id?: string
          paid_from_balance?: boolean
          pause_started_at?: string | null
          paused_seconds?: number
          payment_status?: string
          rate_min_charge_snapshot?: number | null
          rate_plan_id?: string
          rate_price_per_hour_snapshot?: number | null
          rate_rounding_minutes_snapshot?: number | null
          reservation_id?: string | null
          session_mode?: string | null
          settled_at?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["session_status"]
          subtotal_ils?: number | null
          tenant_id?: string | null
          ticket_id?: string | null
          timer_minutes?: number | null
          total_ils?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_rate_plan_id_fkey"
            columns: ["rate_plan_id"]
            isOneToOne: false
            referencedRelation: "rate_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          id: string
          key: string
          tenant_id: string | null
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          tenant_id?: string | null
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          close_time: string | null
          closing_cash_ils: number | null
          created_at: string
          difference_ils: number | null
          employee_id: string
          expected_cash_ils: number | null
          id: string
          open_time: string
          opening_cash_ils: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          close_time?: string | null
          closing_cash_ils?: number | null
          created_at?: string
          difference_ils?: number | null
          employee_id: string
          expected_cash_ils?: number | null
          id?: string
          open_time?: string
          opening_cash_ils?: number
          tenant_id?: string | null
        }
        Update: {
          close_time?: string | null
          closing_cash_ils?: number | null
          created_at?: string
          difference_ils?: number | null
          employee_id?: string
          expected_cash_ils?: number | null
          id?: string
          open_time?: string
          opening_cash_ils?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shifts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      ticket_counters: {
        Row: {
          day: string
          last_no: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          last_no?: number
          tenant_id: string
        }
        Update: {
          day?: string
          last_no?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_counters_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_items: {
        Row: {
          created_at: string
          id: string
          item_type: Database["public"]["Enums"]["item_type"]
          name: string
          qty: number
          ref_id: string | null
          tenant_id: string | null
          ticket_id: string
          total_ils: number
          unit_cost_ils: number | null
          unit_price_ils: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_type: Database["public"]["Enums"]["item_type"]
          name: string
          qty?: number
          ref_id?: string | null
          tenant_id?: string | null
          ticket_id: string
          total_ils: number
          unit_cost_ils?: number | null
          unit_price_ils: number
        }
        Update: {
          created_at?: string
          id?: string
          item_type?: Database["public"]["Enums"]["item_type"]
          name?: string
          qty?: number
          ref_id?: string | null
          tenant_id?: string | null
          ticket_id?: string
          total_ils?: number
          unit_cost_ils?: number | null
          unit_price_ils?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_items_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          discount_ils: number
          id: string
          refund_amount_ils: number | null
          status: Database["public"]["Enums"]["ticket_status"]
          tenant_id: string | null
          ticket_no: string
          total_ils: number
          void_reason: string | null
          void_type: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          discount_ils?: number
          id?: string
          refund_amount_ils?: number | null
          status?: Database["public"]["Enums"]["ticket_status"]
          tenant_id?: string | null
          ticket_no: string
          total_ils?: number
          void_reason?: string | null
          void_type?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          discount_ils?: number
          id?: string
          refund_amount_ils?: number | null
          status?: Database["public"]["Enums"]["ticket_status"]
          tenant_id?: string | null
          ticket_no?: string
          total_ils?: number
          void_reason?: string | null
          void_type?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_customer_balance: {
        Args: {
          p_balance_id: string
          p_change_minutes: number
          p_movement_type: string
          p_reason: string
        }
        Returns: Json
      }
      adjust_stock: {
        Args: {
          p_movement_type: string
          p_product_id: string
          p_quantity_change: number
          p_reason: string
        }
        Returns: Json
      }
      compute_promotion_discount: {
        Args: {
          _promotion_id: string
          _scope: string
          _subtotal: number
          _tenant: string
        }
        Returns: number
      }
      compute_session_billing: { Args: { p_session_id: string }; Returns: Json }
      end_session: { Args: { p_session_id: string }; Returns: undefined }
      find_customer_by_phone: { Args: { p_phone: string }; Returns: Json }
      find_or_create_customer: {
        Args: { p_name: string; p_phone?: string }
        Returns: string
      }
      get_audit_events: {
        Args: {
          p_action?: string
          p_actor?: string
          p_end?: string
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_start?: string
        }
        Returns: Json
      }
      get_customer_profile: { Args: { p_customer_id: string }; Returns: Json }
      get_dashboard_metrics: { Args: { p_today_start: string }; Returns: Json }
      get_inventory_movements: {
        Args: { p_limit?: number; p_offset?: number; p_product_id: string }
        Returns: Json
      }
      get_report_metrics: {
        Args: { p_bucket?: string; p_end: string; p_start: string }
        Returns: Json
      }
      get_shift_reconciliation: { Args: { p_shift_id: string }; Returns: Json }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_user_tenant_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      log_audit_event: {
        Args: {
          _action: string
          _actor?: string
          _entity: string
          _entity_id: string
          _metadata?: Json
          _tenant?: string
        }
        Returns: undefined
      }
      next_ticket_no: { Args: { _tenant: string }; Returns: string }
      normalize_phone: { Args: { p: string }; Returns: string }
      pause_session: { Args: { p_session_id: string }; Returns: undefined }
      process_sale:
        | {
            Args: {
              p_items: Json
              p_manual_discount_ils?: number
              p_payments: Json
              p_promotion_id?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_customer_id?: string
              p_items: Json
              p_manual_discount_ils?: number
              p_payments: Json
              p_promotion_id?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_customer_id: string
              p_items: Json
              p_manual_discount_ils: number
              p_payments: Json
              p_promotion_id: string
              p_request_id: string
            }
            Returns: Json
          }
      record_shift_correction: {
        Args: { p_amount_ils: number; p_reason: string; p_shift_id: string }
        Returns: undefined
      }
      report_device_issue: {
        Args: {
          p_description?: string
          p_device_id: string
          p_issue_type?: string
        }
        Returns: string
      }
      restock_product: {
        Args: {
          p_note?: string
          p_product_id: string
          p_quantity: number
          p_supplier?: string
          p_unit_cost_ils?: number
        }
        Returns: Json
      }
      resume_session: { Args: { p_session_id: string }; Returns: undefined }
      sell_loyalty_package:
        | {
            Args: { p_customer_id: string; p_package_id: string }
            Returns: string
          }
        | {
            Args: {
              p_customer_id: string
              p_package_id: string
              p_payments: Json
            }
            Returns: Json
          }
        | {
            Args: {
              p_customer_id: string
              p_package_id: string
              p_payments: Json
              p_request_id: string
            }
            Returns: Json
          }
      settle_session: {
        Args: {
          p_manual_discount_ils?: number
          p_payments?: Json
          p_promotion_id?: string
          p_session_id: string
        }
        Returns: Json
      }
      shift_cash_breakdown: {
        Args: { p_from: string; p_tenant: string; p_to: string }
        Returns: Json
      }
      shift_expected_cash: {
        Args: { b: Json; p_opening: number }
        Returns: number
      }
      start_session:
        | {
            Args: {
              p_controller_count?: number
              p_customer_balance_id?: string
              p_deduct_minutes?: number
              p_device_id: string
              p_rate_plan_id: string
              p_session_mode?: string
              p_timer_minutes?: number
            }
            Returns: string
          }
        | {
            Args: {
              p_controller_count?: number
              p_customer_balance_id?: string
              p_customer_id?: string
              p_deduct_minutes?: number
              p_device_id: string
              p_rate_plan_id: string
              p_reservation_id?: string
              p_session_mode?: string
              p_timer_minutes?: number
            }
            Returns: string
          }
      transfer_session: {
        Args: { p_session_id: string; p_target_device_id: string }
        Returns: undefined
      }
      update_device_maintenance: {
        Args: { p_id: string; p_resolution_note?: string; p_status: string }
        Returns: undefined
      }
      validate_payment_parts: {
        Args: { _payments: Json; _total: number }
        Returns: Json
      }
      void_expense: {
        Args: { p_expense_id: string; p_reason: string }
        Returns: undefined
      }
      void_ticket: {
        Args: {
          p_mode?: string
          p_reason: string
          p_refund_amount_ils?: number
          p_ticket_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "cashier" | "super_admin"
      device_type: "playstation" | "pc"
      item_type: "session" | "product" | "package"
      payment_method: "cash" | "card" | "mixed"
      session_status: "running" | "paused" | "ended"
      ticket_status: "open" | "paid" | "void"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "cashier", "super_admin"],
      device_type: ["playstation", "pc"],
      item_type: ["session", "product", "package"],
      payment_method: ["cash", "card", "mixed"],
      session_status: ["running", "paused", "ended"],
      ticket_status: ["open", "paid", "void"],
    },
  },
} as const
