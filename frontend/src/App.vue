<template>
  <div class="app-container">
    <h1>文件上传下载系统</h1>
    
    <!-- 文件上传区域 -->
    <el-card class="upload-card">
      <template #header>
        <div class="card-header">
          <span>文件上传</span>
        </div>
      </template>
      
      <el-form :model="uploadForm" label-width="80px">
        <el-form-item label="项目名称">
          <el-input v-model="uploadForm.projectName" placeholder="请输入项目名称" />
        </el-form-item>
        
        <el-form-item label="选择文件">
          <el-upload
            ref="upload"
            :auto-upload="false"
            :multiple="true"
            :on-change="handleFileChange"
            :file-list="fileList"
            class="upload-demo"
          >
            <el-button type="primary">点击选择文件</el-button>
            <template #tip>
              <div class="el-upload__tip">
                支持多选文件上传
              </div>
            </template>
          </el-upload>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="submitUpload" :loading="uploading">
            上传文件
          </el-button>
          <el-button @click="resetUpload">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- 文件列表和筛选区域 -->
    <el-card class="file-list-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>文件列表</span>
        </div>
      </template>
      
      <!-- 筛选条件 -->
      <el-form :model="filterForm" label-width="80px" class="filter-form">
        <el-form-item label="项目名称">
          <el-input v-model="filterForm.projectName" placeholder="请输入项目名称" @input="handleFilter" />
        </el-form-item>
        
        <el-form-item label="上传日期">
          <el-date-picker
            v-model="filterForm.date"
            type="date"
            placeholder="选择日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            @change="handleFilter"
          />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleFilter">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 文件列表 -->
      <el-table :data="filteredFiles" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="originalName" label="文件名" />
        <el-table-column prop="projectName" label="项目名称" />
        <el-table-column prop="uploadDate" label="上传日期" />
        <el-table-column prop="fileSize" label="文件大小" width="120">
          <template #default="scope">
            {{ formatFileSize(scope.row.fileSize) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="scope">
            <el-button type="primary" size="small" @click="downloadFile(scope.row.id)">
              下载
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination" v-if="total > 0">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="currentPage"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
        />
      </div>
    </el-card>
  </div>
</template>

<script>
import axios from 'axios'

export default {
  name: 'App',
  data() {
    return {
      // 上传相关
      uploadForm: {
        projectName: ''
      },
      fileList: [],
      uploading: false,
      
      // 筛选相关
      filterForm: {
        projectName: '',
        date: ''
      },
      
      // 文件列表相关
      files: [],
      filteredFiles: [],
      loading: false,
      currentPage: 1,
      pageSize: 10,
      total: 0
    }
  },
  mounted() {
    this.getFileList()
  },
  methods: {
    // 文件上传相关方法
    handleFileChange(file, fileList) {
      this.fileList = fileList
    },
    
    submitUpload() {
      if (!this.uploadForm.projectName) {
        this.$message.error('请输入项目名称')
        return
      }
      
      if (this.fileList.length === 0) {
        this.$message.error('请选择文件')
        return
      }
      
      const formData = new FormData()
      this.fileList.forEach(file => {
        formData.append('files', file.raw)
      })
      formData.append('projectName', this.uploadForm.projectName)
      
      this.uploading = true
      
      axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }).then(response => {
        this.$message.success('文件上传成功')
        this.resetUpload()
        this.getFileList()
      }).catch(error => {
        this.$message.error('文件上传失败')
        console.error(error)
      }).finally(() => {
        this.uploading = false
      })
    },
    
    resetUpload() {
      this.fileList = []
      this.uploadForm.projectName = ''
    },
    
    // 文件列表相关方法
    getFileList() {
      this.loading = true
      
      axios.get('/api/files', {
        params: {
          projectName: this.filterForm.projectName,
          date: this.filterForm.date,
          page: this.currentPage,
          pageSize: this.pageSize
        }
      }).then(response => {
        this.files = response.data.files
        this.filteredFiles = response.data.files
        this.total = response.data.total
      }).catch(error => {
        this.$message.error('获取文件列表失败')
        console.error(error)
      }).finally(() => {
        this.loading = false
      })
    },
    
    // 筛选相关方法
    handleFilter() {
      this.currentPage = 1
      this.getFileList()
    },
    
    resetFilter() {
      this.filterForm = {
        projectName: '',
        date: ''
      }
      this.currentPage = 1
      this.getFileList()
    },
    
    // 分页相关方法
    handleSizeChange(size) {
      this.pageSize = size
      this.getFileList()
    },
    
    handleCurrentChange(current) {
      this.currentPage = current
      this.getFileList()
    },
    
    // 下载文件
    downloadFile(id) {
      window.open(`/api/download/${id}`)
    },
    
    // 格式化文件大小
    formatFileSize(bytes) {
      if (bytes === 0) return '0 B'
      const k = 1024
      const sizes = ['B', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }
  }
}
</script>

<style>
.app-container {
  max-width: 1200px;
  margin: 20px auto;
  padding: 0 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-form {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  text-align: right;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
}
</style>