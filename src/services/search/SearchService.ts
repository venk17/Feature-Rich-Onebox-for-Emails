import { elasticsearchClient } from '@/config/database.js';
import { EmailDocument, SearchParams, SearchResult } from '@/types/email.js';
import { createChildLogger } from '@/utils/logger.js';

export class SearchService {
  private logger = createChildLogger('SearchService');

  async indexEmail(email: EmailDocument): Promise<void> {
    try {
      await elasticsearchClient.index({
        index: 'emails',
        id: email.id,
        body: email
      });

      this.logger.debug(`Email indexed: ${email.id}`);
    } catch (error) {
      this.logger.error('Error indexing email:', error);
      throw error;
    }
  }

  async searchEmails(params: SearchParams): Promise<SearchResult> {
    try {
      const {
        query = '',
        accountId,
        folder,
        category,
        from,
        to,
        startDate,
        endDate,
        page = 1,
        limit = 20,
        sortBy = 'date',
        sortOrder = 'desc'
      } = params;

      const must: any[] = [];
      const filter: any[] = [];

      // Text search across subject and body
      if (query) {
        must.push({
          multi_match: {
            query,
            fields: ['subject^2', 'body', 'from'],
            type: 'best_fields',
            fuzziness: 'AUTO'
          }
        });
      }

      // Filters
      if (accountId) {
        filter.push({ term: { accountId } });
      }

      if (folder) {
        filter.push({ term: { folder } });
      }

      if (category) {
        filter.push({ term: { aiCategory: category } });
      }

      if (from) {
        filter.push({ 
          wildcard: { 
            'from.keyword': `*${from}*` 
          } 
        });
      }

      if (to) {
        filter.push({ 
          terms: { 
            to: Array.isArray(to) ? to : [to] 
          } 
        });
      }

      // Date range
      if (startDate || endDate) {
        const dateRange: any = {};
        if (startDate) dateRange.gte = startDate;
        if (endDate) dateRange.lte = endDate;
        
        filter.push({
          range: {
            date: dateRange
          }
        });
      }

      // Build the query
      const esQuery: any = {
        bool: {}
      };

      if (must.length > 0) {
        esQuery.bool.must = must;
      }

      if (filter.length > 0) {
        esQuery.bool.filter = filter;
      }

      // If no conditions, match all
      if (must.length === 0 && filter.length === 0) {
        esQuery.match_all = {};
      }

      // Pagination
      const from = (page - 1) * limit;

      // Sort
      const sort: any = {};
      sort[sortBy] = { order: sortOrder };

      const searchResult = await elasticsearchClient.search({
        index: 'emails',
        body: {
          query: esQuery,
          from,
          size: limit,
          sort: [sort],
          highlight: {
            fields: {
              subject: {},
              body: {
                fragment_size: 150,
                number_of_fragments: 3
              }
            }
          }
        }
      });

      const emails = searchResult.body.hits.hits.map((hit: any) => ({
        ...hit._source,
        _highlights: hit.highlight
      }));

      const total = searchResult.body.hits.total.value;
      const totalPages = Math.ceil(total / limit);

      return {
        emails,
        total,
        page,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      };

    } catch (error) {
      this.logger.error('Error searching emails:', error);
      throw error;
    }
  }

  async getEmailById(id: string): Promise<EmailDocument | null> {
    try {
      const result = await elasticsearchClient.get({
        index: 'emails',
        id
      });

      return result.body._source as EmailDocument;
    } catch (error) {
      if (error.statusCode === 404) {
        return null;
      }
      this.logger.error('Error getting email by ID:', error);
      throw error;
    }
  }

  async updateEmail(id: string, updates: Partial<EmailDocument>): Promise<void> {
    try {
      await elasticsearchClient.update({
        index: 'emails',
        id,
        body: {
          doc: {
            ...updates,
            indexedAt: new Date()
          }
        }
      });

      this.logger.debug(`Email updated: ${id}`);
    } catch (error) {
      this.logger.error('Error updating email:', error);
      throw error;
    }
  }

  async deleteEmail(id: string): Promise<void> {
    try {
      await elasticsearchClient.delete({
        index: 'emails',
        id
      });

      this.logger.debug(`Email deleted: ${id}`);
    } catch (error) {
      this.logger.error('Error deleting email:', error);
      throw error;
    }
  }

  async getStats(): Promise<any> {
    try {
      const result = await elasticsearchClient.search({
        index: 'emails',
        body: {
          size: 0,
          aggs: {
            total_emails: {
              value_count: {
                field: 'id'
              }
            },
            by_category: {
              terms: {
                field: 'aiCategory',
                size: 10
              }
            },
            by_account: {
              terms: {
                field: 'accountId',
                size: 10
              }
            },
            by_folder: {
              terms: {
                field: 'folder',
                size: 10
              }
            },
            recent_activity: {
              date_histogram: {
                field: 'date',
                calendar_interval: '1d',
                order: { _key: 'desc' }
              }
            }
          }
        }
      });

      return result.body.aggregations;
    } catch (error) {
      this.logger.error('Error getting email stats:', error);
      throw error;
    }
  }
}